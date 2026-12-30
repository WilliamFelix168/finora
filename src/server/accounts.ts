import { and, eq, isNull, lt, min, ne, or, sql } from "drizzle-orm";
import type { z } from "zod";
import { accounts, entries } from "../db/schema";
import type { accountSchema } from "../lib/validation";
import type { UserTx } from "./with-user";

type AccountInput = z.output<typeof accountSchema>;

export type AccountError =
  | "name_taken"
  | "before_first_account"
  | "entry_before_opening"
  | "balance_not_zero"
  | "not_found";

export type AccountResult = { ok: true } | { ok: false; code: AccountError };

const fail = (code: AccountError): AccountResult => ({ ok: false, code });

const usesAccount = or(
  eq(entries.accountId, accounts.id),
  eq(entries.toAccountId, accounts.id),
);

// R-ACC-9. A negative expense is a refund, so subtracting it adds money back.
const balance = sql`${accounts.openingBalance} + coalesce(sum(
  case when ${entries.toAccountId} = ${accounts.id} or ${entries.type} in ('income', 'withdrawal')
    then ${entries.amount} else -${entries.amount} end
), 0)`.mapWith(Number);

const selectAccounts = (tx: UserTx) =>
  tx
    .select({
      id: accounts.id,
      name: accounts.name,
      type: accounts.type,
      openingBalance: accounts.openingBalance,
      openingDate: accounts.openingDate,
      archivedAt: accounts.archivedAt,
      balance,
    })
    .from(accounts)
    .leftJoin(entries, usesAccount)
    .groupBy(accounts.id);

export const listAccounts = (tx: UserTx) =>
  selectAccounts(tx).orderBy(sql`lower(${accounts.name})`);

export type Account = Awaited<ReturnType<typeof listAccounts>>[number];

async function firstOpeningDate(tx: UserTx) {
  const [row] = await tx
    .select({ date: min(accounts.openingDate) })
    .from(accounts);
  return row.date;
}

// Locked so an entry or edit saved at the same moment cannot slip past the checks.
async function lockActive(tx: UserTx, id: string) {
  const [row] = await tx
    .select({ openingDate: accounts.openingDate })
    .from(accounts)
    .where(and(eq(accounts.id, id), isNull(accounts.archivedAt)))
    .for("update");
  return row;
}

export async function createAccount(
  tx: UserTx,
  userId: string,
  input: AccountInput,
): Promise<AccountResult> {
  const first = await firstOpeningDate(tx);
  if (first && input.openingDate < first) return fail("before_first_account");

  const rows = await tx
    .insert(accounts)
    .values({ userId, ...input })
    .onConflictDoNothing()
    .returning({ id: accounts.id });
  return rows.length ? { ok: true } : fail("name_taken");
}

export async function updateAccount(
  tx: UserTx,
  id: string,
  input: AccountInput,
): Promise<AccountResult> {
  const current = await lockActive(tx, id);
  if (!current) return fail("not_found");

  // The first account itself may move earlier; the others may not go before it (R-ACC-3).
  const first = await firstOpeningDate(tx);
  if (first && current.openingDate > first && input.openingDate < first) {
    return fail("before_first_account");
  }

  const earlierEntries = await tx
    .select({ id: entries.id })
    .from(entries)
    .where(
      and(
        or(eq(entries.accountId, id), eq(entries.toAccountId, id)),
        lt(entries.date, input.openingDate),
      ),
    )
    .limit(1);
  if (earlierEntries.length) return fail("entry_before_opening");

  const sameName = await tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(
      and(
        sql`lower(${accounts.name}) = lower(${input.name})`,
        ne(accounts.id, id),
      ),
    );
  if (sameName.length) return fail("name_taken");

  await tx.update(accounts).set(input).where(eq(accounts.id, id));
  return { ok: true };
}

export async function archiveAccount(
  tx: UserTx,
  id: string,
): Promise<AccountResult> {
  if (!(await lockActive(tx, id))) return fail("not_found");
  const [account] = await selectAccounts(tx).where(eq(accounts.id, id));
  if (account.balance !== 0) return fail("balance_not_zero");

  await tx
    .update(accounts)
    .set({ archivedAt: sql`now()` })
    .where(eq(accounts.id, id));
  return { ok: true };
}

export async function reopenAccount(
  tx: UserTx,
  id: string,
): Promise<AccountResult> {
  const rows = await tx
    .update(accounts)
    .set({ archivedAt: null })
    .where(eq(accounts.id, id))
    .returning({ id: accounts.id });
  return rows.length ? { ok: true } : fail("not_found");
}
