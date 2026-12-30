import { describe, expect, it } from "vitest";
import {
  accountSchema,
  assetSchema,
  categorySchema,
  entrySchema,
  signUpSchema,
} from "./validation";

const base = {
  date: "2020-01-15",
  amount: "50rb",
  accountId: "00000000-0000-4000-8000-0000000000a1",
};
const expense = {
  type: "expense",
  ...base,
  categoryId: "00000000-0000-4000-8000-0000000000c1",
};

function firstError(result: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) {
  return result.error?.issues[0]?.message;
}

describe("entrySchema", () => {
  it("parses amount text to whole rupiah", () => {
    const r = entrySchema.safeParse(expense);
    expect(r.success && r.data.amount).toBe(50000);
  });

  it("accepts a negative expense (refund)", () => {
    const r = entrySchema.safeParse({ ...expense, amount: "-20.000" });
    expect(r.success && r.data.amount).toBe(-20000);
  });

  it.each([
    "income",
    "contribution",
  ] as const)("rejects negative %s", (type) => {
    const input =
      type === "income"
        ? {
            type,
            ...base,
            amount: "-1000",
            categoryId: "00000000-0000-4000-8000-0000000000c1",
          }
        : {
            type,
            ...base,
            amount: "-1000",
            assetId: "00000000-0000-4000-8000-0000000000f1",
          };
    expect(entrySchema.safeParse(input).success).toBe(false);
  });

  it("rejects negative transfer and withdrawal", () => {
    expect(
      entrySchema.safeParse({
        type: "transfer",
        date: base.date,
        amount: "-1000",
        fromAccountId: "00000000-0000-4000-8000-0000000000a1",
        toAccountId: "00000000-0000-4000-8000-0000000000a2",
      }).success,
    ).toBe(false);
    expect(
      entrySchema.safeParse({
        type: "withdrawal",
        ...base,
        amount: "-1000",
        assetId: "00000000-0000-4000-8000-0000000000f1",
      }).success,
    ).toBe(false);
  });

  it.each([
    "0",
    "",
    "1,5rb",
    "1.000.000.000.000",
  ])("rejects amount %j", (amount) => {
    expect(entrySchema.safeParse({ ...expense, amount }).success).toBe(false);
  });

  it("rejects a future date and an impossible date", () => {
    expect(
      entrySchema.safeParse({ ...expense, date: "2999-01-01" }).success,
    ).toBe(false);
    for (const date of [
      "2026-02-30",
      "2026-13-01",
      "2026-12-32",
      "2023-02-29",
      "abc",
      "",
    ]) {
      expect(entrySchema.safeParse({ ...expense, date }).success).toBe(false);
    }
  });

  it("accepts a real leap day", () => {
    expect(
      entrySchema.safeParse({ ...expense, date: "2024-02-29" }).success,
    ).toBe(true);
  });

  it("limits note to 200 characters", () => {
    expect(
      entrySchema.safeParse({ ...expense, note: "x".repeat(200) }).success,
    ).toBe(true);
    expect(
      entrySchema.safeParse({ ...expense, note: "x".repeat(201) }).success,
    ).toBe(false);
  });

  it("requires a category for income and expense", () => {
    expect(entrySchema.safeParse({ type: "expense", ...base }).success).toBe(
      false,
    );
  });

  it("rejects an id that is not a UUID", () => {
    const r = entrySchema.safeParse({ ...expense, accountId: "abc" });
    expect(r.error?.issues.map((i) => i.path)).toEqual([["accountId"]]);
  });

  it("rejects transfer to the same account (R-ENT-8)", () => {
    const r = entrySchema.safeParse({
      type: "transfer",
      date: base.date,
      amount: "1000",
      fromAccountId: "00000000-0000-4000-8000-0000000000a1",
      toAccountId: "00000000-0000-4000-8000-0000000000a1",
    });
    expect(r.success).toBe(false);
    expect(firstError(r)).toBe("Akun asal dan tujuan tidak boleh sama.");
  });

  it("accepts contribution and withdrawal with asset", () => {
    expect(
      entrySchema.safeParse({
        type: "contribution",
        ...base,
        assetId: "00000000-0000-4000-8000-0000000000f1",
      }).success,
    ).toBe(true);
    expect(
      entrySchema.safeParse({
        type: "withdrawal",
        ...base,
        assetId: "00000000-0000-4000-8000-0000000000f1",
      }).success,
    ).toBe(true);
  });
});

describe("accountSchema", () => {
  const valid = {
    name: "BCA",
    type: "bank",
    openingBalance: "0",
    openingDate: "2020-01-01",
  };

  it("accepts a zero opening balance", () => {
    const r = accountSchema.safeParse(valid);
    expect(r.success && r.data.openingBalance).toBe(0);
  });

  it("rejects negative balance, bad type, empty and 51-char name", () => {
    expect(
      accountSchema.safeParse({ ...valid, openingBalance: "-1000" }).success,
    ).toBe(false);
    expect(accountSchema.safeParse({ ...valid, type: "credit" }).success).toBe(
      false,
    );
    expect(accountSchema.safeParse({ ...valid, name: "  " }).success).toBe(
      false,
    );
    expect(
      accountSchema.safeParse({ ...valid, name: "x".repeat(51) }).success,
    ).toBe(false);
  });
});

describe("assetSchema and categorySchema", () => {
  it("rejects a future asset opening date", () => {
    expect(
      assetSchema.safeParse({ name: "Emas", openingDate: "2999-01-01" })
        .success,
    ).toBe(false);
    expect(
      assetSchema.safeParse({ name: "Emas", openingDate: "2020-01-01" })
        .success,
    ).toBe(true);
  });

  it("validates category name and kind", () => {
    expect(
      categorySchema.safeParse({ name: "Makan", kind: "expense" }).success,
    ).toBe(true);
    expect(
      categorySchema.safeParse({ name: "Makan", kind: "asset" }).success,
    ).toBe(false);
    expect(categorySchema.safeParse({ name: "", kind: "income" }).success).toBe(
      false,
    );
  });
});

describe("signUpSchema", () => {
  it("accepts passwords of 8 to 72 characters only", () => {
    const accepts = (length: number) =>
      signUpSchema.safeParse({
        email: "a@mail.test",
        password: "x".repeat(length),
      }).success;
    expect([7, 8, 72, 73].map(accepts)).toEqual([false, true, true, false]);
  });
});
