import { describe, expect, it } from "vitest";
import {
  householdLimit,
  limitsForFilter,
  parseLimitCents,
  resolveLimitsForWeek,
  type BudgetRow,
} from "./budget-limits";
import { WEEKLY_LIMITS_CENTS } from "./categories";

describe("resolveLimitsForWeek", () => {
  it("falls back to the defaults when nothing has been customised", () => {
    expect(resolveLimitsForWeek([], "2026-10-26")).toEqual(WEEKLY_LIMITS_CENTS);
  });

  it("applies a change from its own week onward", () => {
    const rows: BudgetRow[] = [
      { category: "GROCERIES", weekStart: "2026-10-26", limitCents: 200_00 },
    ];

    expect(resolveLimitsForWeek(rows, "2026-10-26").GROCERIES).toBe(200_00);
    expect(resolveLimitsForWeek(rows, "2026-11-02").GROCERIES).toBe(200_00);
  });

  it("leaves earlier weeks on the previous value", () => {
    const rows: BudgetRow[] = [
      { category: "GROCERIES", weekStart: "2026-10-26", limitCents: 200_00 },
    ];

    expect(resolveLimitsForWeek(rows, "2026-10-19").GROCERIES).toBe(
      WEEKLY_LIMITS_CENTS.GROCERIES,
    );
  });

  it("uses the newest row effective on or before the week", () => {
    const rows: BudgetRow[] = [
      { category: "GROCERIES", weekStart: "2026-10-05", limitCents: 160_00 },
      { category: "GROCERIES", weekStart: "2026-10-26", limitCents: 200_00 },
      { category: "GROCERIES", weekStart: "2026-11-09", limitCents: 250_00 },
    ];

    expect(resolveLimitsForWeek(rows, "2026-10-19").GROCERIES).toBe(160_00);
    expect(resolveLimitsForWeek(rows, "2026-11-02").GROCERIES).toBe(200_00);
    expect(resolveLimitsForWeek(rows, "2026-11-09").GROCERIES).toBe(250_00);
  });

  it("is not affected by row order", () => {
    const ascending: BudgetRow[] = [
      { category: "DINING", weekStart: "2026-10-05", limitCents: 60_00 },
      { category: "DINING", weekStart: "2026-10-26", limitCents: 90_00 },
    ];

    expect(resolveLimitsForWeek(ascending, "2026-10-26").DINING).toBe(90_00);
    expect(
      resolveLimitsForWeek([...ascending].reverse(), "2026-10-26").DINING,
    ).toBe(90_00);
  });

  it("keeps categories independent", () => {
    const rows: BudgetRow[] = [
      { category: "GASOLINE", weekStart: "2026-10-26", limitCents: 80_00 },
    ];
    const limits = resolveLimitsForWeek(rows, "2026-10-26");

    expect(limits.GASOLINE).toBe(80_00);
    expect(limits.GROCERIES).toBe(WEEKLY_LIMITS_CENTS.GROCERIES);
    expect(limits.DINING).toBe(WEEKLY_LIMITS_CENTS.DINING);
  });

  it("allows a limit of zero rather than treating it as unset", () => {
    const rows: BudgetRow[] = [
      { category: "ENTERTAINMENT", weekStart: "2026-10-26", limitCents: 0 },
    ];

    expect(resolveLimitsForWeek(rows, "2026-10-26").ENTERTAINMENT).toBe(0);
  });

  it("does not mutate the shared defaults", () => {
    const before = WEEKLY_LIMITS_CENTS.GROCERIES;
    resolveLimitsForWeek(
      [{ category: "GROCERIES", weekStart: "2026-10-26", limitCents: 999_00 }],
      "2026-10-26",
    );

    expect(WEEKLY_LIMITS_CENTS.GROCERIES).toBe(before);
  });
});

describe("householdLimit", () => {
  it("sums every category", () => {
    const limits = resolveLimitsForWeek([], "2026-10-26");
    expect(householdLimit(limits)).toBe(390_00);
  });

  it("reflects a customised category", () => {
    const limits = resolveLimitsForWeek(
      [{ category: "GROCERIES", weekStart: "2026-10-26", limitCents: 200_00 }],
      "2026-10-26",
    );
    expect(householdLimit(limits)).toBe(440_00);
  });
});

describe("limitsForFilter", () => {
  const limits = resolveLimitsForWeek([], "2026-10-26");

  it("gives the household view the whole budget", () => {
    expect(limitsForFilter(limits, "ALL", 2)).toEqual(limits);
  });

  it("gives each member an equal share of every category", () => {
    for (const member of ["him", "her"]) {
      const share = limitsForFilter(limits, member, 2);
      expect(share.GROCERIES).toBe(limits.GROCERIES / 2);
      expect(share.DINING).toBe(limits.DINING / 2);
      expect(share.GASOLINE).toBe(limits.GASOLINE / 2);
      expect(share.PERSONAL).toBe(limits.PERSONAL / 2);
      expect(share.ENTERTAINMENT).toBe(limits.ENTERTAINMENT / 2);
    }
  });

  it("splits by however many members the family has", () => {
    const share = limitsForFilter(limits, "him", 3);
    expect(share.GROCERIES).toBe(Math.round(limits.GROCERIES / 3));
  });

  it("treats an empty family as one person rather than dividing by zero", () => {
    expect(limitsForFilter(limits, "him", 0)).toEqual(limits);
  });

  it("scales the household total to match", () => {
    expect(householdLimit(limitsForFilter(limits, "her", 2))).toBe(
      householdLimit(limits) / 2,
    );
  });

  it("splits a customised limit, not the default", () => {
    const customised = resolveLimitsForWeek(
      [{ category: "GROCERIES", weekStart: "2026-10-26", limitCents: 200_00 }],
      "2026-10-26",
    );
    expect(limitsForFilter(customised, "him", 2).GROCERIES).toBe(100_00);
  });

  it("keeps an odd split on whole cents", () => {
    const odd = resolveLimitsForWeek(
      [{ category: "DINING", weekStart: "2026-10-26", limitCents: 75_01 }],
      "2026-10-26",
    );
    const share = limitsForFilter(odd, "her", 2).DINING;
    expect(Number.isInteger(share)).toBe(true);
    expect(share).toBe(3751);
  });

  it("leaves the source limits untouched", () => {
    const before = limits.GROCERIES;
    limitsForFilter(limits, "him", 2);
    expect(limits.GROCERIES).toBe(before);
  });
});

describe("parseLimitCents", () => {
  it("accepts a valid five-dollar multiple", () => {
    expect(parseLimitCents("GROCERIES", "20000")).toEqual({
      category: "GROCERIES",
      limitCents: 200_00,
    });
  });

  it("accepts zero and the maximum", () => {
    expect(parseLimitCents("DINING", "0")).toEqual({
      category: "DINING",
      limitCents: 0,
    });
    expect(parseLimitCents("DINING", "40000")).toEqual({
      category: "DINING",
      limitCents: 400_00,
    });
  });

  it("rejects an unknown category", () => {
    expect(parseLimitCents("YACHTS", "5000")).toEqual({
      error: "Unknown category",
    });
  });

  it("rejects values outside the slider range", () => {
    expect(parseLimitCents("DINING", "-500")).toEqual({
      error: "Weekly limit must be between $0 and $400",
    });
    expect(parseLimitCents("DINING", "40500")).toEqual({
      error: "Weekly limit must be between $0 and $400",
    });
  });

  it("rejects amounts that are not a multiple of five dollars", () => {
    expect(parseLimitCents("DINING", "7300")).toEqual({
      error: "Weekly limit must be a multiple of $5",
    });
  });

  it("rejects non-numeric input", () => {
    expect(parseLimitCents("DINING", "lots")).toEqual({
      error: "Enter a valid amount",
    });
  });
});
