import { describe, expect, it } from "vitest";
import { formatRupiah, MAX_RUPIAH, parseRupiah } from "./money";

const ok = (value: number) => ({ ok: true, value });
const fail = (error: string) => ({ ok: false, error });

describe("parseRupiah", () => {
  it.each([
    "50.000",
    "50000",
    "50rb",
    "50 RB",
    "Rp 50.000",
    " 50000 ",
  ])("reads %j as Rp50.000", (input) => {
    expect(parseRupiah(input)).toEqual(ok(50000));
  });

  it("reads 1.250.000 and 2rb", () => {
    expect(parseRupiah("1.250.000")).toEqual(ok(1250000));
    expect(parseRupiah("2rb")).toEqual(ok(2000));
  });

  it("allows a negative amount (refund)", () => {
    expect(parseRupiah("-50rb")).toEqual(ok(-50000));
  });

  it("rejects empty, zero and decimals", () => {
    expect(parseRupiah("")).toEqual(fail("empty"));
    expect(parseRupiah("   ")).toEqual(fail("empty"));
    expect(parseRupiah("0")).toEqual(fail("zero"));
    expect(parseRupiah("0rb")).toEqual(fail("zero"));
    expect(parseRupiah("50,5")).toEqual(fail("decimal"));
  });

  it("rejects text and misplaced dots", () => {
    expect(parseRupiah("abc")).toEqual(fail("invalid"));
    expect(parseRupiah("50.00")).toEqual(fail("invalid"));
    expect(parseRupiah("50.5")).toEqual(fail("invalid"));
    expect(parseRupiah("1..000")).toEqual(fail("invalid"));
    expect(parseRupiah("1.5rb")).toEqual(fail("invalid"));
    expect(parseRupiah("1,5rb")).toEqual(fail("decimal"));
  });

  it("accepts the maximum and rejects one above it", () => {
    expect(parseRupiah("999.999.999.999")).toEqual(ok(MAX_RUPIAH));
    expect(parseRupiah("1.000.000.000.000")).toEqual(fail("too_large"));
    expect(parseRupiah("-1.000.000.000.000")).toEqual(fail("too_large"));
  });
});

describe("formatRupiah", () => {
  it("groups thousands with dots", () => {
    expect(formatRupiah(50000)).toBe("Rp50.000");
    expect(formatRupiah(1250000)).toBe("Rp1.250.000");
    expect(formatRupiah(0)).toBe("Rp0");
  });

  it("puts the minus sign before Rp", () => {
    expect(formatRupiah(-50000)).toBe("-Rp50.000");
  });
});
