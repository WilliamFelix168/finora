export const MAX_RUPIAH = 999_999_999_999;

export type ParseRupiahResult =
  | { ok: true; value: number }
  | {
      ok: false;
      error: "empty" | "invalid" | "decimal" | "zero" | "too_large";
    };

/** Reads "50.000", "50000" or "50rb" as whole rupiah. A leading "-" is allowed (refund); the caller checks the entry type. */
export function parseRupiah(input: string): ParseRupiahResult {
  let text = input
    .trim()
    .toLowerCase()
    .replace(/^rp\.?\s*/, "");
  if (text === "") return { ok: false, error: "empty" };

  const negative = text.startsWith("-");
  if (negative) text = text.slice(1).trim();

  const thousand = text.endsWith("rb");
  if (thousand) text = text.slice(0, -2).trim();

  if (text.includes(",")) return { ok: false, error: "decimal" };
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(text))
    return { ok: false, error: "invalid" };

  const magnitude = Number(text.replaceAll(".", "")) * (thousand ? 1000 : 1);
  if (magnitude === 0) return { ok: false, error: "zero" };
  if (magnitude > MAX_RUPIAH) return { ok: false, error: "too_large" };

  return { ok: true, value: negative ? -magnitude : magnitude };
}

/** 50000 -> "Rp50.000"; -50000 -> "-Rp50.000". */
export function formatRupiah(amount: number): string {
  const digits = new Intl.NumberFormat("id-ID").format(Math.abs(amount));
  return `${amount < 0 ? "-" : ""}Rp${digits}`;
}
