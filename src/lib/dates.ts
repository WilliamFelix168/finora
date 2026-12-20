const TIME_ZONE = "Asia/Jakarta";

const dayFormat = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day in Asia/Jakarta as "YYYY-MM-DD". Dates are stored without time. */
export function todayInJakarta(now: Date = new Date()): string {
  const p = Object.fromEntries(
    dayFormat.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

/** Month of `now` in Asia/Jakarta as "YYYY-MM". */
export function currentMonth(now: Date = new Date()): string {
  return todayInJakarta(now).slice(0, 7);
}

/** "2026-12" -> { start: "2026-12-01", end: "2027-01-01" }. `end` is exclusive. */
export function monthRange(month: string): { start: string; end: string } {
  const [year, mon] = month.split("-").map(Number);
  const next =
    mon === 12
      ? `${year + 1}-01`
      : `${year}-${String(mon + 1).padStart(2, "0")}`;
  return { start: `${month}-01`, end: `${next}-01` };
}

/** True when `date` ("YYYY-MM-DD") is after today in Asia/Jakarta. ISO strings compare in order. */
export function isFutureDate(date: string, now: Date = new Date()): boolean {
  return date > todayInJakarta(now);
}
