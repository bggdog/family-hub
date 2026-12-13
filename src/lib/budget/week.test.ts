import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDateInTz,
  getCurrentWeekRange,
  getWeekStartOf,
  getWeekRange,
  resolveWeekParam,
  shiftWeek,
} from "./week";

describe("week helpers", () => {
  it("finds the Sunday that starts a mid-week date's week", () => {
    // Wednesday Nov 4, 2026 → Sunday Nov 1
    expect(getWeekStartOf("2026-11-04")).toBe("2026-11-01");
  });

  it("ends the week on Saturday", () => {
    const week = getWeekRange("2026-11-04");
    expect(week.weekStart).toBe("2026-11-01");
    expect(week.weekEnd).toBe("2026-11-07");
  });

  it("starts a new week on Sunday", () => {
    // Saturday Oct 31 closes the prior week; Sunday Nov 1 opens a new one
    expect(getWeekStartOf("2026-10-31")).toBe("2026-10-25");
    expect(getWeekStartOf("2026-11-01")).toBe("2026-11-01");
  });

  it("treats a Sunday as its own week start", () => {
    expect(getWeekStartOf("2026-11-01")).toBe("2026-11-01");
  });

  it("shifts weeks by seven days", () => {
    expect(shiftWeek("2026-11-01", -1)).toBe("2026-10-25");
    expect(shiftWeek("2026-11-01", 1)).toBe("2026-11-08");
  });

  it("clamps future week params to the current week", () => {
    // Fixed "now": Thursday Oct 29, 2026 15:00 UTC ≈ afternoon Central
    const now = new Date("2026-10-29T20:00:00.000Z");
    const current = getCurrentWeekRange(now);
    expect(current.weekStart).toBe("2026-10-25");

    const resolved = resolveWeekParam("2026-11-01", now);
    expect(resolved.weekStart).toBe("2026-10-25");
  });

  it("allows past week params", () => {
    const now = new Date("2026-10-29T20:00:00.000Z");
    const resolved = resolveWeekParam("2026-10-18", now);
    expect(resolved.weekStart).toBe("2026-10-18");
    expect(resolved.weekEnd).toBe("2026-10-24");
  });

  it("formats calendar dates in America/Chicago across a DST weekend", () => {
    // DST ends Sun Nov 1 2026 at 2 AM; after that Central is UTC-6.
    // Nov 1 05:30 UTC = Oct 31 12:30 AM CDT? No — Nov 1 05:00 UTC = Nov 1 12:00 AM CDT.
    const justAfterCentralMidnight = new Date("2026-11-01T05:30:00.000Z");
    expect(formatDateInTz(justAfterCentralMidnight)).toBe("2026-11-01");

    // Late Sunday night Central is still Sunday (CST after the fall-back).
    // Nov 2 05:59 UTC = Nov 1 11:59 PM CST
    const lateSunday = new Date("2026-11-02T05:59:00.000Z");
    expect(formatDateInTz(lateSunday)).toBe("2026-11-01");
    expect(getWeekStartOf(formatDateInTz(lateSunday))).toBe("2026-11-01");
  });

  it("opens a new week at Central midnight Saturday→Sunday", () => {
    // Nov 1 05:00 UTC = Nov 1 12:00 AM CDT (Sunday), a fresh week
    const sundayStart = new Date("2026-11-01T05:00:00.000Z");
    expect(formatDateInTz(sundayStart)).toBe("2026-11-01");
    expect(getCurrentWeekRange(sundayStart).weekStart).toBe("2026-11-01");

    // An hour earlier is still Saturday, closing the prior week
    const stillSaturday = new Date("2026-11-01T04:00:00.000Z");
    expect(formatDateInTz(stillSaturday)).toBe("2026-10-31");
    expect(getCurrentWeekRange(stillSaturday).weekStart).toBe("2026-10-25");
  });

  it("adds days across month boundaries", () => {
    expect(addDays("2026-10-30", 3)).toBe("2026-11-02");
  });
});
