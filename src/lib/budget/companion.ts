import type { CategoryProgress, ProgressTone } from "./budget";
import { getWeekStartOf } from "./week";

/**
 * What the couple is doing on screen. Each mood has its own pose, prop and
 * caption, so the illustration reads as a reaction to the week's numbers.
 */
export type CompanionMood = "wake" | "cheer" | "snack" | "calm" | "shock";

export type CompanionState = {
  mood: CompanionMood;
  /** Short, playful line shown beside the characters. */
  caption: string;
  /** Tiny label above the caption. */
  eyebrow: string;
};

export type CompanionInput = {
  tone: ProgressTone;
  remainingCents: number;
  /** Today in the household timezone, YYYY-MM-DD. */
  today: string;
  /** Spent-to-limit ratio for the dining category, 0–1+. */
  diningRatio: number;
  /** True when nothing has been logged in this week yet. */
  weekUntouched: boolean;
  /** False when viewing a past week, which suppresses the fresh-week greeting. */
  isCurrentWeek: boolean;
};

/** Dining is "running low" once four fifths of its limit is gone. */
const DINING_LOW_RATIO = 0.8;

export function isWeekStart(isoDate: string): boolean {
  return getWeekStartOf(isoDate) === isoDate;
}

export function pickMood(input: CompanionInput): CompanionMood {
  const { tone, remainingCents, today, diningRatio, weekUntouched } = input;

  if (tone === "red" || remainingCents < 0) return "shock";

  // The first day of the week with nothing logged yet: a clean slate.
  if (input.isCurrentWeek && weekUntouched && isWeekStart(today)) return "wake";

  // Dining money nearly gone, but the overall week is still fine.
  if (diningRatio >= DINING_LOW_RATIO) return "snack";

  if (tone === "yellow") return "calm";
  return "cheer";
}

const CAPTIONS: Record<CompanionMood, { eyebrow: string; caption: string }> = {
  wake: {
    eyebrow: "Fresh week",
    caption: "New week, full budget. Let's make it count together.",
  },
  cheer: {
    eyebrow: "On track",
    caption: "Comfortably under. High fives all around!",
  },
  snack: {
    eyebrow: "Dining running low",
    caption: "Dining money is nearly gone — better make this slice last.",
  },
  calm: {
    eyebrow: "Getting close",
    caption: "Creeping up on the limit. Easy does it from here.",
  },
  shock: {
    eyebrow: "Over the line",
    caption: "Oof — we went over. Let's rein it back in together.",
  },
};

export function companionState(input: CompanionInput): CompanionState {
  const mood = pickMood(input);
  return { mood, ...CAPTIONS[mood] };
}

export function diningRatioFrom(rows: CategoryProgress[]): number {
  return rows.find((row) => row.category === "DINING")?.ratio ?? 0;
}
