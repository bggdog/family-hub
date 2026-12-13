import { BudgetShell } from "@/components/budget/budget-shell";
import { BudgetCompanion } from "@/components/budget/budget-companion";
import { CategoryProgressList } from "@/components/budget/category-progress";
import { ExpenseList } from "@/components/budget/expense-list";
import { loadBudgetPage, type BudgetSearchParams } from "@/lib/budget/page";

type PageProps = {
  searchParams: Promise<BudgetSearchParams>;
};

export default async function BudgetPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { data, currentMemberId } = await loadBudgetPage(params);

  const viewedMember =
    data.view === "ALL"
      ? null
      : (data.members.find((m) => m.id === data.view) ?? null);

  return (
    <BudgetShell
      week={data.week}
      view={data.view}
      members={data.members}
      today={data.today}
      rows={data.rows}
      currentMemberId={currentMemberId}
    >
      {data.dbError ? (
        <div className="mb-4 rounded-2xl border border-warn/30 bg-warn-soft px-4 py-3 text-sm">
          <p className="font-bold text-warn">Budget tables not ready yet</p>
          <p className="mt-1 text-muted-foreground">
            Run <code className="font-mono text-xs">npm run db:push</code> to
            create the expenses and category budget tables.
          </p>
          <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
            {data.dbError}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-7">
        <div className="flex-[999_1_560px] lg:flex-[999_1_420px] xl:flex-[999_1_560px] min-w-0 flex flex-col gap-4">
          <BudgetCompanion
            mood={data.companion.mood}
            eyebrow={data.companion.eyebrow}
            caption={data.companion.caption}
            tone={data.household.tone}
            remainingCents={data.household.remainingCents}
            spentCents={data.household.spentCents}
            limitCents={data.household.limitCents}
            memberName={viewedMember?.name ?? null}
          />

          <CategoryProgressList
            rows={data.rows}
            household={data.household}
            showHousehold={false}
            weekStart={data.week.weekStart}
            person={data.view}
            carry={data.carry}
          />
        </div>

        <div className="flex-[1_1_320px] lg:flex-[1_1_280px] xl:flex-[1_1_320px] min-w-[280px] lg:min-w-[260px] xl:min-w-[280px] flex flex-col gap-4">
          <div>
            <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              This week
            </h2>
            <ExpenseList
              expenses={data.filteredExpenses.slice(0, 8)}
              members={data.members}
              today={data.today}
              view={data.view}
            />
          </div>
        </div>
      </div>
    </BudgetShell>
  );
}
