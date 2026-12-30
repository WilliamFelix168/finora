"use server";

import { revalidatePath } from "next/cache";
import { accountSchema, id as idSchema } from "@/lib/validation";
import {
  type AccountError,
  type AccountResult,
  archiveAccount,
  createAccount,
  reopenAccount,
  updateAccount,
} from "@/server/accounts";
import { requireUserId } from "@/server/session";
import { type UserTx, withUser } from "@/server/with-user";

const MESSAGES: Record<AccountError, string> = {
  name_taken: "Nama sudah dipakai akun lain, termasuk akun yang diarsipkan.",
  before_first_account:
    "Tanggal mulai tidak boleh sebelum tanggal mulai akun pertama.",
  entry_before_opening: "Ada transaksi sebelum tanggal mulai itu.",
  balance_not_zero:
    "Saldo belum Rp0. Pindahkan saldonya ke akun lain dulu, lalu arsipkan.",
  not_found: "Akun tidak ditemukan.",
};

export type AccountValues = Record<
  "name" | "type" | "openingBalance" | "openingDate",
  string
>;
export type SaveState = {
  error?: string;
  saved?: boolean;
  values?: AccountValues;
};

export async function saveAccount(
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const userId = await requireUserId();
  const text = (key: string) => String(formData.get(key) ?? "");
  const values = {
    name: text("name"),
    type: text("type"),
    openingBalance: text("openingBalance"),
    openingDate: text("openingDate"),
  };
  const input = accountSchema.safeParse(values);
  if (!input.success) return { values, error: input.error.issues[0].message };

  const accountId = formData.get("id");
  const id = idSchema.safeParse(accountId);
  if (accountId !== null && !id.success) {
    return { values, error: MESSAGES.not_found };
  }
  const result = await withUser(userId, (tx) =>
    id.success
      ? updateAccount(tx, id.data, input.data)
      : createAccount(tx, userId, input.data),
  );
  if (!result.ok) return { values, error: MESSAGES[result.code] };
  revalidatePath("/accounts");
  return { saved: true };
}

export type ArchiveState = { error?: string };

async function change(
  formData: FormData,
  act: (tx: UserTx, id: string) => Promise<AccountResult>,
): Promise<ArchiveState> {
  const userId = await requireUserId();
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return { error: MESSAGES.not_found };
  const result = await withUser(userId, (tx) => act(tx, id.data));
  if (!result.ok) return { error: MESSAGES[result.code] };
  revalidatePath("/accounts");
  return {};
}

export async function archive(_previous: ArchiveState, formData: FormData) {
  return change(formData, archiveAccount);
}

export async function reopen(_previous: ArchiveState, formData: FormData) {
  return change(formData, reopenAccount);
}
