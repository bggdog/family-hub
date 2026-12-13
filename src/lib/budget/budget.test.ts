import { describe, expect, it } from "vitest";
import {
  buildCategoryProgress,
  householdProgress,
  progressTone,
  sumSpent,
} from "./budget";
import { resolveLimitsForWeek } from "./budget-limits";

/** The defaults, as every week resolves before any limit is customised. */
const defaults = resolveLimitsForWeek([], "2026-10-26");

describe("budget progress", () => {
  it("is green under 80%", () => {
    // Groceries limit 15000; 79% = 11850
    expect(progressTone(11_850, 15_000)).toBe("green");
  });

  it("is yellow from 80% through 100%", () => {
    expect(progressTone(12_000, 15_000)).toBe("yellow");
    expect(progressTone(15_000, 15_000)).toBe("yellow");
  });

  it("is red when over the limit", () => {
    expect(progressTone(15_001, 15_000)).toBe("red");
  });

  it("builds progress for every category with remaining balances", () => {
    const rows = buildCategoryProgress(
      {
        GROCERIES: 40_00,
        DINING: 80_00, // over 75
      },
      defaults,
    );
    expect(rows).toHaveLength(5);

    const groceries = rows.find((r) => r.category === "GROCERIES")!;
    expect(groceries.spentCents).toBe(40_00);
    expect(groceries.remainingCents).toBe(110_00);
    expect(groceries.tone).toBe("green");

    const dining = rows.find((r) => r.category === "DINING")!;
    expect(dining.remainingCents).toBe(-5_00);
    expect(dining.tone).toBe("red");

    const gas = rows.find((r) => r.category === "GASOLINE")!;
    expect(gas.spentCents).toBe(0);
    expect(gas.tone).toBe("green");
  });

  it("sums household spend against the $390 cap", () => {
    const spent = sumSpent({
      GROCERIES: 150_00,
      DINING: 75_00,
      GASOLINE: 40_00,
      PERSONAL: 75_00,
      ENTERTAINMENT: 50_00,
    });
    expect(spent).toBe(390_00);
    const house = householdProgress(spent, 390_00);
    expect(house.limitCents).toBe(390_00);
    expect(house.remainingCents).toBe(0);
    expect(house.tone).toBe("yellow");
  });

  it("scores against customised limits rather than the defaults", () => {
    const limits = resolveLimitsForWeek(
      [{ category: "DINING", weekStart: "2026-10-26", limitCents: 120_00 }],
      "2026-10-26",
    );
    const rows = buildCategoryProgress({ DINING: 80_00 }, limits);

    const dining = rows.find((r) => r.category === "DINING")!;
    expect(dining.limitCents).toBe(120_00);
    expect(dining.remainingCents).toBe(40_00);
    expect(dining.tone).toBe("green");
  });

  it("treats a zero limit as immediately over once anything is spent", () => {
    const limits = resolveLimitsForWeek(
      [{ category: "PERSONAL", weekStart: "2026-10-26", limitCents: 0 }],
      "2026-10-26",
    );
    const rows = buildCategoryProgress({ PERSONAL: 1_00 }, limits);

    const personal = rows.find((r) => r.category === "PERSONAL")!;
    expect(personal.limitCents).toBe(0);
    expect(personal.tone).toBe("red");
  });
});
