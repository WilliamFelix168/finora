import { sql } from "drizzle-orm";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { accounts, assets, categories, entries } from "../db/schema";
import { type UserTx, withUser } from "./with-user";

// Needs local Supabase + migrations. Data is committed (withUser opens its own transaction), then cleaned up.
const owner = postgres(process.env.DATABASE_URL as string, {
  max: 1,
  onnotice: () => {},
});

let a: string;
let b: string;
let aAccount: string;
let aAsset: string;
let aCategory: string;
let aEntry: string;

async function newUser() {
  const [row] =
    await owner`insert into auth.users (id) values (gen_random_uuid()) returning id`;
  return row.id as string;
}

beforeAll(async () => {
  a = await newUser();
  b = await newUser();
  await withUser(a, async (tx) => {
    [{ id: aAccount }] = await tx
      .insert(accounts)
      .values({
        userId: a,
        name: "BCA",
        type: "bank",
        openingBalance: 0,
        openingDate: "2026-01-01",
      })
      .returning({ id: accounts.id });
    [{ id: aAsset }] = await tx
      .insert(assets)
      .values({ userId: a, name: "Reksa dana", openingDate: "2026-01-01" })
      .returning({ id: assets.id });
    [{ id: aCategory }] = await tx
      .insert(categories)
      .values({ userId: a, kind: "income", name: "Freelance" })
      .returning({ id: categories.id });
    [{ id: aEntry }] = await tx
      .insert(entries)
      .values({
        userId: a,
        type: "income",
        date: "2026-02-01",
        amount: 100,
        accountId: aAccount,
        categoryId: aCategory,
      })
      .returning({ id: entries.id });
  });
});

afterAll(async () => {
  for (const t of ["entries", "accounts", "assets", "categories"]) {
    await owner.unsafe(`delete from ${t} where user_id in ('${a}', '${b}')`);
  }
  await owner`delete from auth.users where id in (${a}, ${b})`;
  await owner.end();
});

type Insert = (tx: UserTx, userId: string) => Promise<unknown>;

// One case per table so a missing policy on any single table turns its own cases red.
const tables: {
  name: string;
  id: () => string;
  set: string;
  insertFor: Insert;
}[] = [
  {
    name: "accounts",
    id: () => aAccount,
    set: "name = 'hijack'",
    insertFor: (tx, userId) =>
      tx.insert(accounts).values({
        userId,
        name: "Fake",
        type: "cash",
        openingBalance: 0,
        openingDate: "2026-01-01",
      }),
  },
  {
    name: "assets",
    id: () => aAsset,
    set: "name = 'hijack'",
    insertFor: (tx, userId) =>
      tx
        .insert(assets)
        .values({ userId, name: "Fake", openingDate: "2026-01-01" }),
  },
  {
    name: "categories",
    id: () => aCategory,
    set: "name = 'hijack'",
    insertFor: (tx, userId) =>
      tx.insert(categories).values({ userId, kind: "income", name: "Fake" }),
  },
  {
    name: "entries",
    id: () => aEntry,
    set: "amount = 999",
    insertFor: (tx, userId) =>
      tx.insert(entries).values({
        userId,
        type: "income",
        date: "2026-02-01",
        amount: 1,
        accountId: aAccount,
        categoryId: aCategory,
      }),
  },
];

const RLS_VIOLATION = { cause: { code: "42501" } };

describe("withUser isolation (R-AUTH-7)", () => {
  it.each(tables)("lets a user read own rows in $name", ({ name }) =>
    withUser(a, async (tx) => {
      expect(
        await tx.execute(sql`select id from ${sql.identifier(name)}`),
      ).toHaveLength(name === "categories" ? 11 : 1); // 10 seeded + 1 test row
    }));

  it.each(tables)("shows another user no rows in $name, even by id", ({
    name,
    id,
  }) =>
    withUser(b, async (tx) => {
      expect(
        await tx.execute(
          sql`select id from ${sql.identifier(name)} where user_id = ${a}`,
        ),
      ).toHaveLength(0);
      expect(
        await tx.execute(
          sql`select id from ${sql.identifier(name)} where id = ${id()}`,
        ),
      ).toHaveLength(0);
    }));

  it.each(tables)("lets another user update nothing in $name", async ({
    name,
    id,
    set,
  }) => {
    const rows = await withUser(b, (tx) =>
      tx.execute(
        sql`update ${sql.identifier(name)} set ${sql.raw(set)} where id = ${id()} returning id`,
      ),
    );
    expect(rows).toHaveLength(0);
  });

  it.each(tables)("lets another user delete nothing in $name", async ({
    name,
    id,
  }) => {
    const rows = await withUser(b, (tx) =>
      tx.execute(
        sql`delete from ${sql.identifier(name)} where id = ${id()} returning id`,
      ),
    );
    expect(rows).toHaveLength(0);
    const own = await withUser(a, (tx) =>
      tx.execute(
        sql`select id from ${sql.identifier(name)} where id = ${id()}`,
      ),
    );
    expect(own).toHaveLength(1);
  });

  it.each(
    tables,
  )("rejects a row in $name written with someone else's user_id", ({
    insertFor,
  }) =>
    expect(withUser(b, (tx) => insertFor(tx, a))).rejects.toMatchObject(
      RLS_VIOLATION,
    ));

  it.each(tables)("rejects moving own row in $name to another user", ({
    name,
    id,
  }) =>
    expect(
      withUser(a, (tx) =>
        tx.execute(
          sql`update ${sql.identifier(name)} set user_id = ${b} where id = ${id()}`,
        ),
      ),
    ).rejects.toMatchObject(RLS_VIOLATION));

  it("rejects an entry that points at another user's account, asset, or category", async () => {
    const mine = await withUser(b, async (tx) => {
      const [acc] = await tx
        .insert(accounts)
        .values({
          userId: b,
          name: "Mine",
          type: "bank",
          openingBalance: 0,
          openingDate: "2026-01-01",
        })
        .returning({ id: accounts.id });
      return acc.id;
    });
    const base = { userId: b, date: "2026-02-01", amount: 1 };
    const attempts = [
      { ...base, type: "income", accountId: aAccount, categoryId: aCategory },
      { ...base, type: "contribution", accountId: mine, assetId: aAsset },
    ];
    for (const row of attempts) {
      await expect(
        withUser(b, (tx) => tx.insert(entries).values(row)),
      ).rejects.toMatchObject({
        cause: { code: "23503" },
      });
    }
  });

  it("sees nothing for a user id that has no rows", () =>
    withUser("00000000-0000-0000-0000-000000000000", async (tx) => {
      expect(await tx.select().from(entries)).toHaveLength(0);
    }));
});
