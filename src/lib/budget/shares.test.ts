import { describe, expect, it } from "vitest";
import { appearsInView, shareForView, spentByCategoryForView } from "./shares";

const TWO = ["him", "her"];
const THREE = ["him", "her", "kid"];

const his = { ownerId: "him", amountCents: 40_00, category: "GROCERIES" } as const;
const hers = { ownerId: "her", amountCents: 30_00, category: "GROCERIES" } as const;
const shared = { ownerId: null, amountCents: 6_26, category: "DINING" } as const;

describe("shareForView", () => {
  it("counts the full amount in the household view", () => {
    expect(shareForView(his, "ALL", TWO)).toBe(40_00);
    expect(shareForView(shared, "ALL", TWO)).toBe(6_26);
  });

  it("counts a member's own expense in full", () => {
    expect(shareForView(his, "him", TWO)).toBe(40_00);
    expect(shareForView(hers, "her", TWO)).toBe(30_00);
  });

  it("ignores another member's expense", () => {
    expect(shareForView(his, "her", TWO)).toBe(0);
    expect(shareForView(hers, "him", TWO)).toBe(0);
  });

  it("splits a family expense evenly", () => {
    expect(shareForView(shared, "him", TWO)).toBe(3_13);
    expect(shareForView(shared, "her", TWO)).toBe(3_13);
  });

  it("keeps the shares summing to the exact amount", () => {
    for (const memberIds of [TWO, THREE]) {
      for (const amountCents of [1, 3, 5_01, 7_77, 99_99, 6_26, 10_00]) {
        const expense = { ownerId: null, amountCents };
        const total = memberIds.reduce(
          (sum, id) => sum + shareForView(expense, id, memberIds),
          0,
        );
        expect(total).toBe(amountCents);
      }
    }
  });

  it("gives spare cents to the earliest members", () => {
    const odd = { ownerId: null, amountCents: 5_01 };
    expect(shareForView(odd, "him", TWO)).toBe(2_51);
    expect(shareForView(odd, "her", TWO)).toBe(2_50);

    // 1000 / 3 = 333 each, with one cent spare.
    const three = { ownerId: null, amountCents: 10_00 };
    expect(shareForView(three, "him", THREE)).toBe(334);
    expect(shareForView(three, "her", THREE)).toBe(333);
    expect(shareForView(three, "kid", THREE)).toBe(333);
  });

  it("counts nothing for someone outside the family", () => {
    expect(shareForView(shared, "stranger", TWO)).toBe(0);
  });
});

describe("appearsInView", () => {
  it("shows everything in the household view", () => {
    expect(appearsInView(his, "ALL")).toBe(true);
    expect(appearsInView(shared, "ALL")).toBe(true);
  });

  it("shows family expenses to each member", () => {
    expect(appearsInView(shared, "him")).toBe(true);
    expect(appearsInView(shared, "her")).toBe(true);
  });

  it("hides another member's expenses", () => {
    expect(appearsInView(his, "her")).toBe(false);
    expect(appearsInView(hers, "him")).toBe(false);
  });
});

describe("spentByCategoryForView", () => {
  const expenses = [his, hers, shared];

  it("totals full amounts for the household view", () => {
    expect(spentByCategoryForView(expenses, "ALL", TWO)).toEqual({
      GROCERIES: 70_00,
      DINING: 6_26,
    });
  });

  it("totals a member's own spend plus their share of family expenses", () => {
    expect(spentByCategoryForView(expenses, "him", TWO)).toEqual({
      GROCERIES: 40_00,
      DINING: 3_13,
    });
    expect(spentByCategoryForView(expenses, "her", TWO)).toEqual({
      GROCERIES: 30_00,
      DINING: 3_13,
    });
  });

  it("leaves a category absent when nothing counts toward it", () => {
    const onlyHers = spentByCategoryForView([hers], "him", TWO);
    expect(onlyHers.GROCERIES).toBeUndefined();
  });
});
