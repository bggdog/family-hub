"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BudgetView } from "@/lib/budget/categories";
import type { BudgetMember } from "@/lib/budget/types";
import {
  formatWeekLabel,
  getCurrentWeekRange,
  shiftWeek,
  type WeekRange,
} from "@/lib/budget/week";

const SECTIONS = [
  { href: "/budget", label: "Overview" },
  { href: "/budget/history", label: "History" },
  { href: "/budget/settings", label: "Settings" },
] as const;

export function BudgetHeader({
  week,
  view,
  members,
}: {
  week: WeekRange;
  view: BudgetView;
  members: BudgetMember[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = getCurrentWeekRange();

  function withParams(
    base: string,
    overrides: { week?: string | null; person?: string | null },
  ) {
    const params = new URLSearchParams(searchParams.toString());

    if ("week" in overrides) {
      if (!overrides.week || overrides.week === current.weekStart) {
        params.delete("week");
      } else {
        params.set("week", overrides.week);
      }
    }
    if ("person" in overrides) {
      if (!overrides.person || overrides.person === "ALL") {
        params.delete("person");
      } else {
        params.set("person", overrides.person);
      }
    }

    const q = params.toString();
    return q ? `${base}?${q}` : base;
  }

  const prev = shiftWeek(week.weekStart, -1);
  const next = shiftWeek(week.weekStart, 1);
  const canGoNext = next <= current.weekStart;
  const isCurrentWeek = week.weekStart === current.weekStart;

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight">Budget</h1>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {isCurrentWeek ? "This week · " : ""}
            {formatWeekLabel(week)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href={withParams(pathname, { week: prev })}
            aria-label="Previous week"
            className="inline-flex size-9 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-accent"
          >
            <ChevronLeft className="size-4" />
          </Link>
          {canGoNext ? (
            <Link
              href={withParams(pathname, { week: next })}
              aria-label="Next week"
              className="inline-flex size-9 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-accent"
            >
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span
              aria-hidden
              className="inline-flex size-9 items-center justify-center rounded-full bg-muted/50 text-muted-foreground/40"
            >
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
      </div>

      {/* Sub-sections of the budget */}
      <nav
        aria-label="Budget sections"
        className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto px-1"
      >
        {SECTIONS.map((section) => {
          const active =
            section.href === "/budget"
              ? pathname === "/budget"
              : pathname.startsWith(section.href);
          return (
            <Link
              key={section.href}
              href={withParams(section.href, {})}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-ink text-cream"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {section.label}
            </Link>
          );
        })}
      </nav>

      {/* Whose budget is on screen */}
      <div className="scrollbar-none flex w-full gap-1 overflow-x-auto rounded-full bg-muted p-1 sm:w-fit">
        <FilterTab
          href={withParams(pathname, { person: null })}
          label="Everyone"
          active={view === "ALL"}
        />
        {members.map((member) => (
          <FilterTab
            key={member.id}
            href={withParams(pathname, { person: member.id })}
            label={member.name}
            color={member.color}
            active={view === member.id}
          />
        ))}
      </div>
    </div>
  );
}

function FilterTab({
  href,
  label,
  color,
  active,
}: {
  href: string;
  label: string;
  color?: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        // Even thirds on a phone; sized to the name on anything wider.
        "relative flex-1 shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-center text-xs font-bold transition-colors sm:flex-none sm:px-5",
        active ? "text-primary-foreground" : "text-muted-foreground",
      )}
    >
      {active ? (
        <motion.span
          layoutId="budget-person-filter"
          className="absolute inset-0 rounded-full bg-primary"
          style={color ? { backgroundColor: color } : undefined}
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      ) : null}
      <span className="relative">{label}</span>
    </Link>
  );
}
