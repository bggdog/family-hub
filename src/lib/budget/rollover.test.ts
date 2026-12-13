import { describe, expect, it } from "vitest";
import {
  ROLLOVER_START_WEEK,
  accrueCarry,
  applyCarry,
  carryIntoWeek,
  rollsOver,
  weekStartsBetween,
} from "./rollover";
import { resolveLimitsForWeek, limitsForFilter } from "./budget-limits";
import { addDays } from "./week";

const MEMBERS = ["him", "her"];
/** The week after tracking begins — the first that can carry a balance in. */
const SECOND_WEEK = addDays(ROLLOVER_START_WEEK, 7);
/** A day inside the first tracked week. */
const DAY_IN_FIRST_WEEK = addDays(ROLLOVER_START_WEEK, 3);
const half = limitsForFilter(
  resolveLimitsForWeek([], ROLLOVER_START_WEEK),
  "her",
  MEMBERS.length,
);

describe("rollsOver", () => {
  it("excludes groceries, which is a fixed weekly shop", () => {
    expect(rollsOver("GROCERIES")).toBe(false);
  });

  it("includes every discretionary category", () => {
    for (const category of [
      "DINING",
      "GASOLINE",
      "PERSONAL",
      "ENTERTAINMENT",
    ] as const) {
      expect(rollsOver(category)).toBe(true);
    }
  });
});

describe("weekStartsBetween", () => {
  it("lists the weeks before the target, excluding it", () => {
    expect(weekStartsBetween("2026-11-01", "2026-11-22")).toEqual([
      "2026-11-01",
      "2026-11-08",
      "2026-11-15",
    ]);
  });

  it("is empty when the target is the start week", () => {
    expect(weekStartsBetween("2026-11-01", "2026-11-01")).toEqual([]);
  });

  it("crosses a month boundary", () => {
    expect(weekStartsBetween("2026-11-29", "2026-12-13")).toEqual([
      "2026-11-29",
      "2026-12-06",
    ]);
  });
});

describe("accrueCarry", () => {
  it("banks what a week leaves unspent", () => {
    const carry = accrueCarry([{ limits: half, spent: { DINING: 10_00 } }]);
    // Her dining share is $37.50; spending $10 banks $27.50
    expect(carry.DINING).toBe(27_50);
  });

  it("never banks groceries", () => {
    const carry = accrueCarry([{ limits: half, spent: {} }]);
    expect(carry.GROCERIES).toBe(0);
    expect(carry.DINING).toBe(half.DINING);
  });

  it("accumulates across several weeks without a cap", () => {
    const carry = accrueCarry([
      { limits: half, spent: { GASOLINE: 0 } },
      { limits: half, spent: { GASOLINE: 0 } },
      { limits: half, spent: { GASOLINE: 0 } },
    ]);
    // $20 a week banked three times
    expect(carry.GASOLINE).toBe(60_00);
  });

  it("carries overspending forward as a deficit", () => {
    const carry = accrueCarry([
      { limits: half, spent: { DINING: 50_00 } }, // $12.50 over her $37.50
    ]);
    expect(carry.DINING).toBe(-12_50);
  });

  it("lets a banked balance absorb a later overspend", () => {
    const carry = accrueCarry([
      { limits: half, spent: {} }, // banks $37.50
      { limits: half, spent: { DINING: 60_00 } }, // allowance $75, spends $60
    ]);
    expect(carry.DINING).toBe(15_00);
  });

  it("spends the banked balance rather than losing it", () => {
    const carry = accrueCarry([
      { limits: half, spent: {} },
      { limits: half, spent: { DINING: 75_00 } }, // uses the whole allowance
    ]);
    expect(carry.DINING).toBe(0);
  });

  it("returns a zero balance for no weeks", () => {
    expect(accrueCarry([]).DINING).toBe(0);
  });
});

describe("carryIntoWeek", () => {
  const base = {
    view: "her",
    memberIds: MEMBERS,
    budgetRows: [],
    priorExpenses: [],
  };

  it("is zero for the household view", () => {
    const carry = carryIntoWeek({
      ...base,
      view: "ALL",
      weekStart: SECOND_WEEK,
    });
    expect(carry.DINING).toBe(0);
  });

  it("is zero for the first tracked week", () => {
    const carry = carryIntoWeek({ ...base, weekStart: ROLLOVER_START_WEEK });
    expect(carry.DINING).toBe(0);
  });

  it("is zero for weeks before tracking began", () => {
    const carry = carryIntoWeek({
      ...base,
      weekStart: addDays(ROLLOVER_START_WEEK, -7),
    });
    expect(carry.DINING).toBe(0);
  });

  it("banks an untouched first week into the second", () => {
    const carry = carryIntoWeek({ ...base, weekStart: SECOND_WEEK });
    expect(carry.DINING).toBe(37_50);
    expect(carry.GROCERIES).toBe(0);
  });

  it("counts only the viewer's share of a family expense", () => {
    const carry = carryIntoWeek({
      ...base,
      weekStart: SECOND_WEEK,
      priorExpenses: [
        {
          ownerId: null,
          category: "DINING",
          amountCents: 6_26,
          spentOn: DAY_IN_FIRST_WEEK,
        },
      ],
    });
    // $37.50 less her $3.13 share
    expect(carry.DINING).toBe(34_37);
  });

  it("ignores another member's spending", () => {
    const carry = carryIntoWeek({
      ...base,
      weekStart: SECOND_WEEK,
      priorExpenses: [
        {
          ownerId: "him",
          category: "DINING",
          amountCents: 20_00,
          spentOn: DAY_IN_FIRST_WEEK,
        },
      ],
    });
    expect(carry.DINING).toBe(37_50);
  });

  it("uses the limit in force for each past week", () => {
    const carry = carryIntoWeek({
      ...base,
      weekStart: SECOND_WEEK,
      budgetRows: [
        {
          category: "DINING" as const,
          weekStart: ROLLOVER_START_WEEK,
          limitCents: 100_00,
        },
      ],
    });
    // Her half of the raised $100 limit, untouched
    expect(carry.DINING).toBe(50_00);
  });
});

describe("applyCarry", () => {
  it("adds the balance to the week's own limits", () => {
    const carry = accrueCarry([{ limits: half, spent: {} }]);
    const effective = applyCarry(half, carry);
    expect(effective.DINING).toBe(75_00);
    expect(effective.GROCERIES).toBe(half.GROCERIES);
  });

  it("reduces the allowance when a deficit is carried", () => {
    const effective = applyCarry(half, { ...half, DINING: -10_00 });
    expect(effective.DINING).toBe(27_50);
  });
});
