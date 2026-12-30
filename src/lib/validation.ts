import { z } from "zod";
import { isFutureDate } from "./dates";
import { parseRupiah } from "./money";

const AMOUNT_ERRORS = {
  empty: "Nominal wajib diisi.",
  invalid: "Nominal tidak valid. Contoh: 50.000 atau 50rb.",
  decimal: "Nominal harus rupiah bulat, tanpa desimal.",
  zero: "Nominal tidak boleh Rp0.",
  too_large: "Nominal maksimal Rp999.999.999.999.",
} as const;

/** Form text -> whole rupiah. Negative only when `allowNegative` (expense refund). */
const amount = (allowNegative = false) =>
  z.string().transform((text, ctx) => {
    const result = parseRupiah(text);
    if (!result.ok) {
      ctx.addIssue({ code: "custom", message: AMOUNT_ERRORS[result.error] });
      return z.NEVER;
    }
    if (result.value < 0 && !allowNegative) {
      ctx.addIssue({
        code: "custom",
        message: "Nominal tidak boleh negatif untuk jenis ini.",
      });
      return z.NEVER;
    }
    return result.value;
  });

/** Opening balance: whole rupiah, zero or more. "0" is valid here, unlike entries. */
const openingBalance = z.string().transform((text, ctx) => {
  const result = parseRupiah(text);
  if (!result.ok && result.error === "zero") return 0;
  if (!result.ok) {
    ctx.addIssue({ code: "custom", message: AMOUNT_ERRORS[result.error] });
    return z.NEVER;
  }
  if (result.value < 0) {
    ctx.addIssue({
      code: "custom",
      message: "Saldo awal tidak boleh negatif.",
    });
    return z.NEVER;
  }
  return result.value;
});

/** A real calendar day "YYYY-MM-DD" that is not after today in Asia/Jakarta. */
const pastOrTodayDate = z.iso
  .date("Tanggal tidak valid.")
  .refine((d) => !isFutureDate(d), "Tanggal tidak boleh di masa depan.");

const name = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi.")
  .max(50, "Nama maksimal 50 karakter.");

const note = z.string().max(200, "Catatan maksimal 200 karakter.").optional();

export const id = z.uuid("Pilihan wajib diisi.");

export const accountSchema = z.object({
  name,
  type: z.enum(["bank", "ewallet", "cash"], "Jenis akun tidak valid."),
  openingBalance,
  openingDate: pastOrTodayDate,
});

export const assetSchema = z.object({
  name,
  openingDate: pastOrTodayDate,
});

export const categorySchema = z.object({
  name,
  kind: z.enum(["income", "expense"], "Jenis kategori tidak valid."),
});

const entryBase = { date: pastOrTodayDate, note };

export const entrySchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("income"),
    ...entryBase,
    amount: amount(),
    accountId: id,
    categoryId: id,
  }),
  z.object({
    type: z.literal("expense"),
    ...entryBase,
    amount: amount(true),
    accountId: id,
    categoryId: id,
  }),
  z
    .object({
      type: z.literal("transfer"),
      ...entryBase,
      amount: amount(),
      fromAccountId: id,
      toAccountId: id,
    })
    .refine((e) => e.fromAccountId !== e.toAccountId, {
      path: ["toAccountId"],
      message: "Akun asal dan tujuan tidak boleh sama.",
    }),
  z.object({
    type: z.literal("contribution"),
    ...entryBase,
    amount: amount(),
    accountId: id,
    assetId: id,
  }),
  z.object({
    type: z.literal("withdrawal"),
    ...entryBase,
    amount: amount(),
    assetId: id,
    accountId: id,
  }),
]);

export const signUpSchema = z.object({
  email: z.email("Email tidak valid."),
  // Supabase enforces both: the minimum is in supabase/config.jsonc, 72 is its fixed maximum.
  password: z
    .string()
    .min(8, "Password minimal 8 karakter.")
    .max(72, "Password maksimal 72 karakter."),
});
