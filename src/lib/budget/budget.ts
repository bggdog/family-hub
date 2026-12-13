import { CATEGORIES, type Category } from "./categories";
import type { CategoryLimits } from "./budget-limits";

export type ProgressTone = "green" | "yellow" | "red";

export type CategoryProgress = {
  category: Category;
  limitCents: number;
  spentCents: number;
  remainingCents: number;
  /** 0–1+ ratio of spent to limit */
  ratio: number;
  tone: ProgressTone;
};

export function progressTone(spentCents: number, limitCents: number): ProgressTone {
  if (spentCents > limitCents) return "red";
  if (limitCents <= 0) return "green";
  const ratio = spentCents / limitCents;
  if (ratio >= 0.8) return "yellow";
  return "green";
}

export function buildCategoryProgress(
  spentByCategory: Partial<Record<Category, number>>,
  limits: CategoryLimits,
): CategoryProgress[] {
  return CATEGORIES.map((category) => {
    const limitCents = limits[category];
    const spentCents = spentByCategory[category] ?? 0;
    return {
      category,
      limitCents,
      spentCents,
      remainingCents: limitCents - spentCents,
      ratio: limitCents > 0 ? spentCents / limitCents : 0,
      tone: progressTone(spentCents, limitCents),
    };
  });
}

export function sumSpent(spentByCategory: Partial<Record<Category, number>>): number {
  return CATEGORIES.reduce(
    (sum, category) => sum + (spentByCategory[category] ?? 0),
    0,
  );
}

export function householdProgress(
  spentCents: number,
  limitCents: number,
): {
  spentCents: number;
  limitCents: number;
  remainingCents: number;
  tone: ProgressTone;
} {
  return {
    spentCents,
    limitCents,
    remainingCents: limitCents - spentCents,
    tone: progressTone(spentCents, limitCents),
  };
}
