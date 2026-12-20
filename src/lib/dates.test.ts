import { describe, expect, it } from "vitest";
import {
  currentMonth,
  isFutureDate,
  monthRange,
  todayInJakarta,
} from "./dates";

describe("todayInJakarta", () => {
  it("rolls to the next day at 00:30 WIB (17:30 UTC the day before)", () => {
    expect(todayInJakarta(new Date("2026-12-16T17:30:00Z"))).toBe("2026-12-17");
  });

  it("stays on the same day at 23:30 WIB (16:30 UTC)", () => {
    expect(todayInJakarta(new Date("2026-12-17T16:30:00Z"))).toBe("2026-12-17");
  });

  it("uses WIB month on the last day of a month", () => {
    const lateOnMonthEnd = new Date("2026-11-30T17:30:00Z"); // 00:30 WIB, 1 Dec
    expect(currentMonth(lateOnMonthEnd)).toBe("2026-12");
    expect(currentMonth(new Date("2026-11-30T16:30:00Z"))).toBe("2026-11");
  });
});

describe("monthRange", () => {
  it("gives first day and exclusive end", () => {
    expect(monthRange("2026-02")).toEqual({
      start: "2026-02-01",
      end: "2026-03-01",
    });
  });

  it("wraps December to January of next year", () => {
    expect(monthRange("2026-12")).toEqual({
      start: "2026-12-01",
      end: "2027-01-01",
    });
  });
});

describe("isFutureDate", () => {
  const now = new Date("2026-12-16T17:30:00Z"); // 17 Dec WIB
  it("rejects tomorrow, accepts today and past", () => {
    expect(isFutureDate("2026-12-18", now)).toBe(true);
    expect(isFutureDate("2026-12-17", now)).toBe(false);
    expect(isFutureDate("2026-12-16", now)).toBe(false);
  });
});
