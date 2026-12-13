import Link from "next/link";
import { BudgetShell } from "@/components/budget/budget-shell";
import { ExpenseList } from "@/components/budget/expense-list";
import { CATEGORY_LABELS, isCategory } from "@/lib/budget/categories";
import { loadBudgetPage, type BudgetSearchParams } from "@/lib/budget/page";

type PageProps = {
  searchParams: Promise<BudgetSearchParams>;
};

export default async function BudgetHistoryPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { data, currentMemberId } = await loadBudgetPage(params);

  const categoryFilter =
    params.category && isCategory(params.category) ? params.category : null;

  const expenses = categoryFilter
    ? data.filteredExpenses.filter((e) => e.category === categoryFilter)
    : data.filteredExpenses;

  const clearHref = (() => {
    const q = new URLSearchParams();
    if (params.week) q.set("week", params.week);
    if (params.person) q.set("person", params.person);
    const s = q.toString();
    return s ? `/budget/history?${s}` : "/budget/history";
  })();

  return (
    <BudgetShell
      week={data.week}
      view={data.view}
      members={data.members}
      today={data.today}
      rows={data.rows}
      currentMemberId={currentMemberId}
    >
      <div className="mx-auto w-full max-w-2xl">
        {categoryFilter ? (
          <div className="mb-4 flex items-center gap-2 text-xs">
            <span className="rounded-full bg-muted px-3 py-1.5 font-semibold">
              {CATEGORY_LABELS[categoryFilter]}
            </span>
            <Link
              href={clearHref}
              className="font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Show all categories
            </Link>
          </div>
        ) : null}

        <ExpenseList
          expenses={expenses}
          members={data.members}
          today={data.today}
          view={data.view}
        />
      </div>
    </BudgetShell>
  );
}
