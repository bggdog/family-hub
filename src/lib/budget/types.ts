import type { Category } from "./categories";

export type ExpenseRow = {
  id: string;
  /** Member who spent it, or null when logged for the whole family. */
  ownerId: string | null;
  category: Category;
  amountCents: number;
  merchant: string | null;
  spentOn: string;
};

/** The members a budget is split between, in the order shares are dealt out. */
export type BudgetMember = {
  id: string;
  name: string;
  color: string;
};
