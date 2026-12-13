import { requireSession } from "@/lib/auth";
import { BudgetShell } from "@/components/budget/budget-shell";
import { BudgetSliders } from "@/components/budget/budget-sliders";
import { Couple } from "@/components/budget/companion/couple";
import { ThemeToggle } from "@/components/theme-toggle";
import { loadCurrentWeekLimits } from "@/lib/budget/week-data";
import { loadBudgetPage, type BudgetSearchParams } from "@/lib/budget/page";

type PageProps = {
  searchParams: Promise<BudgetSearchParams>;
};

export default async function BudgetSettingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await requireSession();
  const [{ data, currentMemberId }, currentLimits] = await Promise.all([
    loadBudgetPage(params),
    loadCurrentWeekLimits(session.familyId),
  ]);

  return (
    <BudgetShell
      week={data.week}
      view={data.view}
      members={data.members}
      today={data.today}
      rows={data.rows}
      currentMemberId={currentMemberId}
    >
      <div className="mx-auto w-full max-w-2xl space-y-3">
        <BudgetSliders limits={currentLimits} />

        <div className="fh-card flex items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold">Appearance</p>
            <p className="text-xs text-muted-foreground">
              Toggle light cream / dark ink
            </p>
          </div>
          <ThemeToggle />
        </div>

        <div className="fh-card overflow-hidden">
          <div className="flex items-center gap-4 p-5 pb-0">
            <div className="w-24 shrink-0">
              <Couple mood="cheer" className="h-auto w-full" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">Your companions</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                The two of them react to the week: cheering when you are under,
                sharing a slice when dining money runs low, and looking rather
                shocked when you go over.
              </p>
            </div>
          </div>
          <p className="p-5 pt-3 text-[11px] text-muted-foreground">
            They respect your system&apos;s reduced-motion setting.
          </p>
        </div>

        <div className="fh-card p-5">
          <p className="text-sm font-semibold">How sharing works</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            An expense logged for the whole family is split evenly between the{" "}
            {data.members.length === 1
              ? "member"
              : `${data.members.length} members`}{" "}
            when one of you views your own budget, and each weekly limit is
            split the same way. Unspent money rolls over week to week for
            everything except groceries, which starts fresh each week.
          </p>
        </div>
      </div>
    </BudgetShell>
  );
}
