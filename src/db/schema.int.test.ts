import { existsSync } from "node:fs";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";

// Needs local Supabase running (`npx supabase start`) and migrations applied (`npm run db:migrate`).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const sql = postgres(process.env.DATABASE_URL as string, {
  max: 1,
  onnotice: () => {},
});
afterAll(() => sql.end());

type Tx = postgres.TransactionSql;
const ROLLBACK = Symbol("rollback");

// Every test runs in a transaction that is always rolled back, so the DB stays clean.
async function inTx(fn: (tx: Tx) => Promise<void>) {
  try {
    await sql.begin(async (tx) => {
      await fn(tx);
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
}

async function newUser(tx: Tx) {
  const [row] =
    await tx`insert into auth.users (id) values (gen_random_uuid()) returning id`;
  return row.id as string;
}

interface Seed {
  userId: string;
  accountA: string;
  accountB: string;
  asset: string;
  incomeCat: string;
  expenseCat: string;
}

async function seed(tx: Tx): Promise<Seed> {
  const userId = await newUser(tx);
  const [a] =
    await tx`insert into accounts (user_id, name, type, opening_balance, opening_date)
    values (${userId}, 'BCA', 'bank', 0, '2026-01-01') returning id`;
  const [b] =
    await tx`insert into accounts (user_id, name, type, opening_balance, opening_date)
    values (${userId}, 'GoPay', 'ewallet', 0, '2026-01-01') returning id`;
  const [asset] = await tx`insert into assets (user_id, name, opening_date)
    values (${userId}, 'Reksa dana', '2026-01-01') returning id`;
  const [income] =
    await tx`select id from categories where user_id = ${userId} and kind = 'income' and name = 'Gaji'`; // seeded by the sign-up trigger
  const [expense] =
    await tx`select id from categories where user_id = ${userId} and kind = 'expense' and name = 'Makan'`;
  return {
    userId,
    accountA: a.id as string,
    accountB: b.id as string,
    asset: asset.id as string,
    incomeCat: income.id as string,
    expenseCat: expense.id as string,
  };
}

type Row = {
  type: string;
  amount: number;
  account?: string;
  toAccount?: string | null;
  asset?: string | null;
  category?: string | null;
  note?: string | null;
  clientRequestId?: string | null;
};

function insertEntry(tx: Tx, s: Seed, r: Row) {
  return tx`insert into entries
    (user_id, type, date, amount, note, account_id, to_account_id, asset_id, category_id, client_request_id)
    values (${s.userId}, ${r.type}, '2026-02-01', ${r.amount}, ${r.note ?? null}, ${r.account ?? s.accountA},
      ${r.toAccount ?? null}, ${r.asset ?? null}, ${r.category ?? null}, ${r.clientRequestId ?? null})`;
}

// Match the constraint name too, so a case passes only if the intended constraint fires.
const check = (constraint_name: string | RegExp) => ({
  code: "23514",
  constraint_name:
    constraint_name instanceof RegExp
      ? expect.stringMatching(constraint_name)
      : constraint_name,
});
const unique = (constraint_name: string) => ({
  code: "23505",
  constraint_name,
});
const fk = (constraint_name: string) => ({ code: "23503", constraint_name });

describe("accounts", () => {
  it("rejects a duplicate name ignoring case", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await expect(
        tx`insert into accounts (user_id, name, type, opening_balance, opening_date)
          values (${s.userId}, 'bca', 'cash', 0, '2026-01-01')`,
      ).rejects.toMatchObject(unique("accounts_user_name_key"));
    }));

  it("lets two users use the same name", () =>
    inTx(async (tx) => {
      await seed(tx);
      await seed(tx);
    }));

  it.each([
    [
      "negative opening balance",
      "'X', 'bank', -1",
      "accounts_opening_balance_check",
    ],
    ["unknown type", "'X', 'crypto', 0", "accounts_type_check"],
    ["empty name", "'', 'bank', 0", "accounts_name_length_check"],
    [
      "name over 50 chars",
      `'${"a".repeat(51)}', 'bank', 0`,
      "accounts_name_length_check",
    ],
  ])("rejects %s", (_label, values, constraint) =>
    inTx(async (tx) => {
      const userId = await newUser(tx);
      await expect(
        tx.unsafe(
          `insert into accounts (user_id, name, type, opening_balance, opening_date)
           select '${userId}', v.n, v.t, v.b, '2026-01-01'
           from (select ${values}) as v(n, t, b)`,
        ),
      ).rejects.toMatchObject(check(constraint));
    }));
});

describe("assets", () => {
  it("rejects a duplicate name ignoring case", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await expect(
        tx`insert into assets (user_id, name, opening_date) values (${s.userId}, 'REKSA DANA', '2026-01-01')`,
      ).rejects.toMatchObject(unique("assets_user_name_key"));
    }));
});

describe("categories", () => {
  it("allows the same name under income and expense", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await tx`insert into categories (user_id, kind, name) values (${s.userId}, 'income', 'Makan')`;
    }));

  it("rejects the same name twice under one kind", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await expect(
        tx`insert into categories (user_id, kind, name) values (${s.userId}, 'expense', 'makan')`,
      ).rejects.toMatchObject(unique("categories_user_kind_name_key"));
    }));

  it("rejects an unknown kind", () =>
    inTx(async (tx) => {
      const userId = await newUser(tx);
      await expect(
        tx`insert into categories (user_id, kind, name) values (${userId}, 'transfer', 'X')`,
      ).rejects.toMatchObject(check("categories_kind_check"));
    }));
});

describe("entries: valid shapes", () => {
  it("accepts one valid row of every type, and a negative expense (refund)", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await insertEntry(tx, s, {
        type: "income",
        amount: 100,
        category: s.incomeCat,
      });
      await insertEntry(tx, s, {
        type: "expense",
        amount: 100,
        category: s.expenseCat,
      });
      await insertEntry(tx, s, {
        type: "expense",
        amount: -50,
        category: s.expenseCat,
      });
      await insertEntry(tx, s, {
        type: "transfer",
        amount: 100,
        toAccount: s.accountB,
      });
      await insertEntry(tx, s, {
        type: "contribution",
        amount: 100,
        asset: s.asset,
      });
      await insertEntry(tx, s, {
        type: "withdrawal",
        amount: 100,
        asset: s.asset,
      });
    }));
});

describe("entries: invalid shapes are rejected by the database", () => {
  const cases: [string, (s: Seed) => Row][] = [
    [
      "unknown type",
      (s) => ({ type: "gift", amount: 1, category: s.incomeCat }),
    ],
    [
      "income with amount 0",
      (s) => ({ type: "income", amount: 0, category: s.incomeCat }),
    ],
    [
      "income with negative amount",
      (s) => ({ type: "income", amount: -1, category: s.incomeCat }),
    ],
    ["income without category", () => ({ type: "income", amount: 1 })],
    [
      "income with an asset",
      (s) => ({
        type: "income",
        amount: 1,
        category: s.incomeCat,
        asset: s.asset,
      }),
    ],
    [
      "income with a destination account",
      (s) => ({
        type: "income",
        amount: 1,
        category: s.incomeCat,
        toAccount: s.accountB,
      }),
    ],
    [
      "expense with amount 0",
      (s) => ({ type: "expense", amount: 0, category: s.expenseCat }),
    ],
    ["expense without category", () => ({ type: "expense", amount: 1 })],
    [
      "transfer to the same account",
      (s) => ({ type: "transfer", amount: 1, toAccount: s.accountA }),
    ],
    ["transfer without destination", () => ({ type: "transfer", amount: 1 })],
    [
      "transfer with a category",
      (s) => ({
        type: "transfer",
        amount: 1,
        toAccount: s.accountB,
        category: s.expenseCat,
      }),
    ],
    [
      "transfer with negative amount",
      (s) => ({ type: "transfer", amount: -1, toAccount: s.accountB }),
    ],
    ["contribution without asset", () => ({ type: "contribution", amount: 1 })],
    [
      "contribution with a category",
      (s) => ({
        type: "contribution",
        amount: 1,
        asset: s.asset,
        category: s.incomeCat,
      }),
    ],
    [
      "withdrawal with amount 0",
      (s) => ({ type: "withdrawal", amount: 0, asset: s.asset }),
    ],
    [
      "amount above Rp999.999.999.999",
      (s) => ({
        type: "income",
        amount: 1_000_000_000_000,
        category: s.incomeCat,
      }),
    ],
    [
      "expense below -Rp999.999.999.999",
      (s) => ({
        type: "expense",
        amount: -1_000_000_000_000,
        category: s.expenseCat,
      }),
    ],
    [
      "note over 200 chars",
      (s) => ({
        type: "income",
        amount: 1,
        category: s.incomeCat,
        note: "a".repeat(201),
      }),
    ],
  ];

  // Every case violates the shape check unless listed here.
  const checkFor = (label: string) =>
    label === "unknown type"
      ? "entries_shape_check" // type_check also fails but sorts later; Postgres reports only the first, so it is defense-in-depth
      : label.includes("Rp999")
        ? "entries_amount_cap_check"
        : label.startsWith("note")
          ? "entries_note_length_check"
          : "entries_shape_check";

  it.each(cases)("%s", (label, build) =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await expect(insertEntry(tx, s, build(s))).rejects.toMatchObject(
        check(checkFor(label)),
      );
    }));

  it("accepts a note of exactly 200 chars and the exact amount cap", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await insertEntry(tx, s, {
        type: "income",
        amount: 999_999_999_999,
        category: s.incomeCat,
        note: "a".repeat(200),
      });
    }));
});

const FK_NAMES: Record<string, string> = {
  account: "entries_account_fk",
  "destination account": "entries_to_account_fk",
  asset: "entries_asset_fk",
  category: "entries_category_fk",
};

describe("entries: keys", () => {
  it("rejects a repeated client_request_id for the same user", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      const id = "6f1d1a62-7d5b-4f0b-8a0e-1c2d3e4f5a6b";
      await insertEntry(tx, s, {
        type: "income",
        amount: 1,
        category: s.incomeCat,
        clientRequestId: id,
      });
      await expect(
        insertEntry(tx, s, {
          type: "income",
          amount: 1,
          category: s.incomeCat,
          clientRequestId: id,
        }),
      ).rejects.toMatchObject(unique("entries_user_client_request_key"));
    }));

  it("allows many entries without a client_request_id", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await insertEntry(tx, s, {
        type: "income",
        amount: 1,
        category: s.incomeCat,
      });
      await insertEntry(tx, s, {
        type: "income",
        amount: 1,
        category: s.incomeCat,
      });
    }));

  it.each([
    [
      "account",
      (o: Seed) => ({
        type: "income",
        amount: 1,
        account: o.accountA,
        category: "mine",
      }),
    ],
    [
      "destination account",
      (o: Seed) => ({
        type: "transfer",
        amount: 1,
        account: "mine",
        toAccount: o.accountA,
      }),
    ],
    [
      "asset",
      (o: Seed) => ({ type: "contribution", amount: 1, asset: o.asset }),
    ],
    [
      "category",
      (o: Seed) => ({ type: "income", amount: 1, category: o.incomeCat }),
    ],
  ])("rejects an entry pointing at another user's %s", (label, build) =>
    inTx(async (tx) => {
      const mine = await seed(tx);
      const other = await seed(tx);
      const row = build(other) as Row;
      if (row.category === "mine") row.category = mine.incomeCat;
      if (row.account === "mine") row.account = mine.accountA;
      await expect(insertEntry(tx, mine, row)).rejects.toMatchObject(
        fk(FK_NAMES[label]),
      );
    }));

  it("blocks deleting an account that entries reference", () =>
    inTx(async (tx) => {
      const s = await seed(tx);
      await insertEntry(tx, s, {
        type: "income",
        amount: 1,
        category: s.incomeCat,
      });
      await expect(
        tx`delete from accounts where id = ${s.accountA}`,
      ).rejects.toMatchObject(fk("entries_account_fk"));
    }));
});
