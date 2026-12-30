import { and, eq } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { assets, categories, entries } from "../db/schema";
import {
  archiveAccount,
  createAccount,
  listAccounts,
  reopenAccount,
  updateAccount,
} from "./accounts";
import { type UserTx, withUser } from "./with-user";

const owner = postgres(process.env.DATABASE_URL as string, {
  max: 1,
  onnotice: () => {},
});
const users: string[] = [];
let user: string;

async function newUser() {
  const [row] =
    await owner`insert into auth.users (id) values (gen_random_uuid()) returning id`;
  users.push(row.id);
  return row.id as string;
}

beforeEach(async () => {
  user = await newUser();
});

afterAll(async () => {
  for (const t of ["entries", "accounts", "assets", "categories"]) {
    await owner`delete from ${owner(t)} where user_id = any(${users})`;
  }
  await owner`delete from auth.users where id = any(${users})`;
  await owner.end();
});

const bca = {
  name: "BCA",
  type: "bank" as const,
  openingBalance: 100_000,
  openingDate: "2026-01-01",
};
const gopay = {
  name: "GoPay",
  type: "ewallet" as const,
  openingBalance: 0,
  openingDate: "2026-02-01",
};

const run = <T>(fn: (tx: UserTx) => Promise<T>) => withUser(user, fn);
const create = (input: Parameters<typeof createAccount>[2]) =>
  run((tx) => createAccount(tx, user, input));
const find = async (name: string) => {
  const account = (await run(listAccounts)).find((a) => a.name === name);
  if (!account) throw new Error(`no account ${name}`);
  return account;
};

type NewEntry = Omit<typeof entries.$inferInsert, "userId" | "date">;
const addEntry = (entry: NewEntry, date = "2026-02-10") =>
  run((tx) => tx.insert(entries).values({ userId: user, date, ...entry }));
const categoryId = async (kind: string) => {
  const [row] = await run((tx) =>
    tx
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.kind, kind), eq(categories.name, "Lainnya"))),
  );
  return row.id;
};

describe("createAccount", () => {
  it("rejects a used name in any case, also when that account is archived", async () => {
    await create({ ...bca, openingBalance: 0 });
    const { id } = await find("BCA");
    await run((tx) => archiveAccount(tx, id));
    expect(await create({ ...bca, name: "bca" })).toEqual({
      ok: false,
      code: "name_taken",
    });
  });

  it("accepts the first account's opening date but nothing earlier", async () => {
    await create(bca);
    expect(await create({ ...gopay, openingDate: "2025-12-31" })).toEqual({
      ok: false,
      code: "before_first_account",
    });
    expect(await create({ ...gopay, openingDate: bca.openingDate })).toEqual({
      ok: true,
    });
  });
});

describe("balance (R-ACC-9)", () => {
  it("adds and subtracts every entry type on the right account", async () => {
    await create(bca);
    await create(gopay);
    const accountId = (await find("BCA")).id;
    const toAccountId = (await find("GoPay")).id;
    const income = await categoryId("income");
    const expense = await categoryId("expense");
    const [asset] = await run((tx) =>
      tx
        .insert(assets)
        .values({ userId: user, name: "Emas", openingDate: "2026-01-01" })
        .returning({ id: assets.id }),
    );
    const assetId = asset.id;

    await addEntry({
      type: "income",
      accountId,
      categoryId: income,
      amount: 50_000,
    });
    await addEntry({
      type: "expense",
      accountId,
      categoryId: expense,
      amount: 20_000,
    });
    await addEntry({
      type: "expense",
      accountId,
      categoryId: expense,
      amount: -5_000,
    });
    await addEntry({
      type: "transfer",
      accountId,
      toAccountId,
      amount: 30_000,
    });
    await addEntry({ type: "contribution", accountId, assetId, amount: 7_000 });
    await addEntry({ type: "withdrawal", accountId, assetId, amount: 1_000 });

    expect((await find("BCA")).balance).toBe(99_000);
    expect((await find("GoPay")).balance).toBe(30_000);
  });

  it("goes below zero and follows an edited opening balance", async () => {
    await create(gopay);
    const { id } = await find("GoPay");
    const expense = await categoryId("expense");
    await addEntry({
      type: "expense",
      accountId: id,
      categoryId: expense,
      amount: 10_000,
    });
    expect((await find("GoPay")).balance).toBe(-10_000);

    await run((tx) =>
      updateAccount(tx, id, { ...gopay, openingBalance: 25_000 }),
    );
    expect((await find("GoPay")).balance).toBe(15_000);
  });
});

describe("updateAccount", () => {
  it("moves the opening date up to the first entry, not past it", async () => {
    await create(bca);
    await create(gopay);
    const from = (await find("BCA")).id;
    const { id } = await find("GoPay");
    // GoPay is only the destination, which must count too.
    await addEntry({
      type: "transfer",
      accountId: from,
      toAccountId: id,
      amount: 1,
    });
    const move = (openingDate: string) =>
      run((tx) => updateAccount(tx, id, { ...gopay, openingDate }));

    expect(await move("2026-02-11")).toEqual({
      ok: false,
      code: "entry_before_opening",
    });
    expect(await move("2026-02-10")).toEqual({ ok: true });
  });

  it("lets only the first account move before the first opening date", async () => {
    await create(bca);
    await create(gopay);
    const first = (await find("BCA")).id;
    const later = (await find("GoPay")).id;
    const openingDate = "2025-12-01";
    expect(
      await run((tx) => updateAccount(tx, later, { ...gopay, openingDate })),
    ).toEqual({ ok: false, code: "before_first_account" });
    expect(
      await run((tx) => updateAccount(tx, first, { ...bca, openingDate })),
    ).toEqual({ ok: true });
  });

  it("rejects another account's name but keeps its own", async () => {
    await create(bca);
    await create(gopay);
    const { id } = await find("GoPay");
    const rename = (name: string) =>
      run((tx) => updateAccount(tx, id, { ...gopay, name }));
    expect(await rename("bca")).toEqual({ ok: false, code: "name_taken" });
    expect(await rename("GOPAY")).toEqual({ ok: true });
  });
});

describe("archive and reopen", () => {
  it("refuses a balance that is not zero, then archives, then reopens", async () => {
    await create(bca);
    const { id } = await find("BCA");
    expect(await run((tx) => archiveAccount(tx, id))).toEqual({
      ok: false,
      code: "balance_not_zero",
    });

    await run((tx) => updateAccount(tx, id, { ...bca, openingBalance: 0 }));
    expect(await run((tx) => archiveAccount(tx, id))).toEqual({ ok: true });
    expect((await find("BCA")).archivedAt).not.toBeNull();
    // Otherwise an archived account could get a balance.
    expect(await run((tx) => updateAccount(tx, id, bca))).toEqual({
      ok: false,
      code: "not_found",
    });

    expect(await run((tx) => reopenAccount(tx, id))).toEqual({ ok: true });
    expect((await find("BCA")).archivedAt).toBeNull();
  });

  it("treats another user's account as not found", async () => {
    await create({ ...bca, openingBalance: 0 });
    const { id } = await find("BCA");
    const stranger = await newUser();
    const notFound = { ok: false, code: "not_found" };
    for (const act of [archiveAccount, reopenAccount]) {
      expect(await withUser(stranger, (tx) => act(tx, id))).toEqual(notFound);
    }
    expect(
      await withUser(stranger, (tx) => updateAccount(tx, id, bca)),
    ).toEqual(notFound);
  });
});
