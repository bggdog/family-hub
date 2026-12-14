import { describe, expect, it } from "vitest";
import {
  nextOccurrenceOnOrAfter,
  occursOn,
  occurrencesBetween,
  type SeriesRule,
} from "./recurrence";

// 2026-12-15 is a Tuesday.
const TUESDAY = "2026-12-15";

const rule = (over: Partial<SeriesRule> = {}): SeriesRule => ({
  freq: "weekly",
  startDate: TUESDAY,
  endDate: null,
  ...over,
});

describe("daily", () => {
  it("lands on every day in range", () => {
    expect(
      occurrencesBetween(rule({ freq: "daily" }), "2026-12-15", "2026-12-18"),
    ).toEqual(["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
  });

  it("never starts before the series does", () => {
    expect(
      occurrencesBetween(rule({ freq: "daily" }), "2026-12-13", "2026-12-16"),
    ).toEqual(["2026-12-15", "2026-12-16"]);
  });

  it("stops at the end date", () => {
    expect(
      occurrencesBetween(
        rule({ freq: "daily", endDate: "2026-12-16" }),
        "2026-12-15",
        "2026-12-20",
      ),
    ).toEqual(["2026-12-15", "2026-12-16"]);
  });
});

describe("weekdays", () => {
  it("skips the weekend", () => {
    // 19th is a Saturday, 20th a Sunday.
    expect(
      occurrencesBetween(
        rule({ freq: "weekdays", startDate: "2026-12-14" }),
        "2026-12-14",
        "2026-12-22",
      ),
    ).toEqual([
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-21",
      "2026-12-22",
    ]);
  });
});

describe("weekly", () => {
  it("keeps the start date's weekday", () => {
    const dates = occurrencesBetween(rule(), "2026-12-15", "2027-01-06");
    expect(dates).toEqual([
      "2026-12-15",
      "2026-12-22",
      "2026-12-29",
      "2027-01-05",
    ]);
  });

  it("finds the right day when the window starts much later", () => {
    const dates = occurrencesBetween(rule(), "2027-03-01", "2027-03-15");
    // Still Tuesdays, without walking every week from December.
    expect(dates).toEqual(["2027-03-02", "2027-03-09"]);
  });

  it("does not drift when the window starts mid-week", () => {
    expect(occurrencesBetween(rule(), "2026-12-16", "2026-12-23")).toEqual([
      "2026-12-22",
    ]);
  });
});

describe("biweekly", () => {
  it("falls every fourteen days from the start", () => {
    expect(
      occurrencesBetween(rule({ freq: "biweekly" }), "2026-12-15", "2027-01-30"),
    ).toEqual(["2026-12-15", "2026-12-29", "2027-01-12", "2027-01-26"]);
  });

  it("stays on the series rhythm from a later window", () => {
    expect(
      occurrencesBetween(rule({ freq: "biweekly" }), "2027-01-13", "2027-01-27"),
    ).toEqual(["2027-01-26"]);
  });
});

describe("monthly", () => {
  it("keeps the day of the month", () => {
    expect(
      occurrencesBetween(
        rule({ freq: "monthly", startDate: "2027-01-10" }),
        "2027-01-01",
        "2027-04-30",
      ),
    ).toEqual(["2027-01-10", "2027-02-10", "2027-03-10", "2027-04-10"]);
  });

  it("clamps to the last day in a shorter month rather than skipping it", () => {
    expect(
      occurrencesBetween(
        rule({ freq: "monthly", startDate: "2027-01-31" }),
        "2027-01-01",
        "2027-04-30",
      ),
    ).toEqual(["2027-01-31", "2027-02-28", "2027-03-31", "2027-04-30"]);
  });

  it("handles a leap February", () => {
    expect(
      occurrencesBetween(
        rule({ freq: "monthly", startDate: "2028-01-31" }),
        "2028-02-01",
        "2028-02-29",
      ),
    ).toEqual(["2028-02-29"]);
  });
});

describe("custom days of the week", () => {
  const monWed = (over = {}) =>
    rule({ freq: "custom", byWeekdays: [1, 3], startDate: "2026-12-14", ...over });

  it("falls only on the chosen days", () => {
    // 14 Dec is a Monday.
    expect(occurrencesBetween(monWed(), "2026-12-14", "2026-12-27")).toEqual([
      "2026-12-14",
      "2026-12-16",
      "2026-12-21",
      "2026-12-23",
    ]);
  });

  it("never starts before the series does", () => {
    expect(occurrencesBetween(monWed(), "2026-12-07", "2026-12-17")).toEqual([
      "2026-12-14",
      "2026-12-16",
    ]);
  });

  it("respects an end date", () => {
    expect(
      occurrencesBetween(
        monWed({ endDate: "2026-12-21" }),
        "2026-12-14",
        "2026-12-31",
      ),
    ).toEqual(["2026-12-14", "2026-12-16", "2026-12-21"]);
  });

  it("produces nothing when no days are chosen", () => {
    expect(
      occurrencesBetween(monWed({ byWeekdays: [] }), "2026-12-14", "2026-12-31"),
    ).toEqual([]);
    expect(
      occurrencesBetween(monWed({ byWeekdays: null }), "2026-12-14", "2026-12-31"),
    ).toEqual([]);
  });

  it("handles a single chosen day", () => {
    expect(
      occurrencesBetween(
        monWed({ byWeekdays: [0] }),
        "2026-12-14",
        "2026-12-28",
      ),
    ).toEqual(["2026-12-20", "2026-12-27"]);
  });

  it("works with occursOn and the next-occurrence helper", () => {
    expect(occursOn(monWed(), "2026-12-16")).toBe(true);
    expect(occursOn(monWed(), "2026-12-17")).toBe(false);
    expect(nextOccurrenceOnOrAfter(monWed(), "2026-12-17")).toBe("2026-12-21");
  });
});

describe("weekday parsing and description", () => {
  it("round-trips the stored form", async () => {
    const { parseWeekdays, serializeWeekdays } = await import("./recurrence");
    expect(parseWeekdays("1,3")).toEqual([1, 3]);
    expect(parseWeekdays("3,1,3")).toEqual([1, 3]);
    expect(parseWeekdays("")).toEqual([]);
    expect(parseWeekdays(null)).toEqual([]);
    expect(parseWeekdays("9,x,2")).toEqual([2]);
    expect(serializeWeekdays([3, 1])).toBe("1,3");
  });

  it("reads the way someone would say it", async () => {
    const { describeRecurrence, describeWeekdays } = await import("./recurrence");
    expect(describeWeekdays([1])).toBe("Mon");
    expect(describeWeekdays([1, 3])).toBe("Mon & Wed");
    expect(describeWeekdays([1, 3, 5])).toBe("Mon, Wed & Fri");
    expect(describeWeekdays([0, 1, 2, 3, 4, 5, 6])).toBe("Every day");
    expect(describeRecurrence("custom", [2, 4])).toBe("Tue & Thu");
    expect(describeRecurrence("weekly", null)).toBe("Every week");
  });
});

describe("window handling", () => {
  it("returns nothing when the range is backwards", () => {
    expect(occurrencesBetween(rule(), "2026-12-20", "2026-12-10")).toEqual([]);
  });

  it("returns nothing for a window entirely before the series", () => {
    expect(occurrencesBetween(rule(), "2026-11-01", "2026-12-14")).toEqual([]);
  });

  it("returns nothing after the series ends", () => {
    expect(
      occurrencesBetween(
        rule({ endDate: "2026-12-22" }),
        "2026-12-23",
        "2027-01-30",
      ),
    ).toEqual([]);
  });
});

describe("occursOn", () => {
  it("is true on a matching day and false otherwise", () => {
    expect(occursOn(rule(), "2026-12-22")).toBe(true);
    expect(occursOn(rule(), "2026-12-23")).toBe(false);
  });
});

describe("nextOccurrenceOnOrAfter", () => {
  it("returns the same day when it matches", () => {
    expect(nextOccurrenceOnOrAfter(rule(), "2026-12-22")).toBe("2026-12-22");
  });

  it("skips ahead to the next match", () => {
    expect(nextOccurrenceOnOrAfter(rule(), "2026-12-23")).toBe("2026-12-29");
  });

  it("returns null once the series has ended", () => {
    expect(
      nextOccurrenceOnOrAfter(rule({ endDate: "2026-12-22" }), "2026-12-23"),
    ).toBeNull();
  });

  it("finds a monthly occurrence more than a week out", () => {
    expect(
      nextOccurrenceOnOrAfter(
        rule({ freq: "monthly", startDate: "2027-01-10" }),
        "2027-01-11",
      ),
    ).toBe("2027-02-10");
  });
});

describe("household today", () => {
  it("uses the household's calendar day, not the server's", async () => {
    const { todayIn } = await import("@/lib/dates");
    // 00:18 UTC on the 14th is still the evening of the 13th in Chicago.
    const lateEvening = new Date("2026-12-14T00:18:00Z");
    expect(todayIn("America/Chicago", lateEvening)).toBe("2026-12-13");
    expect(todayIn("UTC", lateEvening)).toBe("2026-12-14");
  });
});

describe("toggleWeekday", () => {
  it("adds, removes and keeps the list sorted", async () => {
    const { toggleWeekday } = await import("./recurrence");
    expect(toggleWeekday([], 3)).toEqual([3]);
    expect(toggleWeekday([3], 1)).toEqual([1, 3]);
    expect(toggleWeekday([1, 3], 3)).toEqual([1]);
  });

  it("composes, so two taps in one batch both land", async () => {
    const { toggleWeekday } = await import("./recurrence");
    // What a functional state update does with two queued taps.
    expect(toggleWeekday(toggleWeekday([], 1), 3)).toEqual([1, 3]);
  });
});
