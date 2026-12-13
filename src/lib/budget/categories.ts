export const HOUSEHOLD_TZ = "America/Chicago";

export const CATEGORIES = [
  "GROCERIES",
  "DINING",
  "GASOLINE",
  "PERSONAL",
  "ENTERTAINMENT",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  GROCERIES: "Groceries",
  DINING: "Dining Out & Fast Food",
  GASOLINE: "Gasoline",
  PERSONAL: "Personal & Shopping",
  ENTERTAINMENT: "Entertainment & Misc",
};

/** Weekly limits in cents, used until a family sets its own. */
export const WEEKLY_LIMITS_CENTS: Record<Category, number> = {
  GROCERIES: 150_00,
  DINING: 75_00,
  GASOLINE: 40_00,
  PERSONAL: 75_00,
  ENTERTAINMENT: 50_00,
};

export const HOUSEHOLD_WEEKLY_LIMIT_CENTS = Object.values(
  WEEKLY_LIMITS_CENTS,
).reduce((sum, n) => sum + n, 0);

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/**
 * Whose budget is on screen: the whole household, or one member by id.
 *
 * Abide had exactly two people, so this was a HUSBAND/WIFE enum. Family Hub
 * has however many members a family has, so the view carries a member id and
 * a shared expense splits across all of them.
 */
export type BudgetView = "ALL" | (string & {});

export function isMemberView(
  view: BudgetView,
  memberIds: string[],
): view is string {
  return view !== "ALL" && memberIds.includes(view);
}

/** Resolves a `?person=` query value to a view this family actually has. */
export function resolveView(
  raw: string | null | undefined,
  memberIds: string[],
): BudgetView {
  if (!raw || raw === "ALL") return "ALL";
  return memberIds.includes(raw) ? raw : "ALL";
}
