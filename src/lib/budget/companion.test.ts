import { describe, expect, it } from "vitest";
import { companionState, isWeekStart, pickMood } from "./companion";
import type { CompanionInput } from "./companion";

const base: CompanionInput = {
  tone: "green",
  remainingCents: 10_000,
  today: "2026-11-04", // a Wednesday
  diningRatio: 0,
  weekUntouched: false,
  isCurrentWeek: true,
};

describe("isWeekStart", () => {
  it("is true only on Sundays, which open the week", () => {
    expect(isWeekStart("2026-11-01")).toBe(true);
    expect(isWeekStart("2026-10-25")).toBe(true);
    expect(isWeekStart("2026-10-26")).toBe(false);
    expect(isWeekStart("2026-10-31")).toBe(false);
  });
});

describe("pickMood", () => {
  it("cheers when comfortably under budget", () => {
    expect(pickMood(base)).toBe("cheer");
  });

  it("is shocked when over budget, even on a fresh Monday", () => {
    expect(pickMood({ ...base, tone: "red" })).toBe("shock");
    expect(
      pickMood({
        ...base,
        remainingCents: -500,
        today: "2026-11-01",
        weekUntouched: true,
      }),
    ).toBe("shock");
  });

  it("wakes up on a fresh Sunday with nothing logged", () => {
    expect(
      pickMood({ ...base, today: "2026-11-01", weekUntouched: true }),
    ).toBe("wake");
  });

  it("does not greet a week start that already has spending", () => {
    expect(
      pickMood({ ...base, today: "2026-11-01", weekUntouched: false }),
    ).toBe("cheer");
  });

  it("does not greet a week start when browsing a past week", () => {
    expect(
      pickMood({
        ...base,
        today: "2026-11-01",
        weekUntouched: true,
        isCurrentWeek: false,
      }),
    ).toBe("cheer");
  });

  it("shares a slice when dining money is nearly gone", () => {
    expect(pickMood({ ...base, diningRatio: 0.85 })).toBe("snack");
  });

  it("prefers the overall warning only once dining is still fine", () => {
    expect(pickMood({ ...base, tone: "yellow", diningRatio: 0.2 })).toBe("calm");
    expect(pickMood({ ...base, tone: "yellow", diningRatio: 0.95 })).toBe(
      "snack",
    );
  });
});

describe("companionState", () => {
  it("pairs every mood with copy", () => {
    const state = companionState({ ...base, tone: "red" });
    expect(state.mood).toBe("shock");
    expect(state.caption).not.toHaveLength(0);
    expect(state.eyebrow).not.toHaveLength(0);
  });
});
