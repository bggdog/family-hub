"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronRight, Plus } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/budget/categories";
import { CATEGORY_META } from "@/components/budget/category-meta";
import { formatCents } from "@/lib/budget/money";
import type { CategoryProgress, ProgressTone } from "@/lib/budget/budget";
import { cn } from "@/lib/utils";
import { useLogSheet } from "@/components/budget/log-sheet-context";

const TONE_TEXT: Record<ProgressTone, string> = {
  green: "text-good",
  yellow: "text-warn",
  red: "text-over",
};

const TONE_BAR: Record<ProgressTone, string> = {
  green: "bg-good",
  yellow: "bg-warn",
  red: "bg-over",
};

function remainingLabel(remainingCents: number) {
  return remainingCents >= 0
    ? `${formatCents(remainingCents)} left`
    : `${formatCents(Math.abs(remainingCents))} over`;
}

export function CategoryProgressList({
  rows,
  household,
  showHousehold = true,
  weekStart,
  person,
  carry,
}: {
  rows: CategoryProgress[];
  household: {
    spentCents: number;
    limitCents: number;
    remainingCents: number;
    tone: ProgressTone;
  };
  showHousehold?: boolean;
  weekStart?: string;
  /** Current person filter, carried through to the history links. */
  person?: string;
  /** Balance carried in per category, when viewing one member. */
  carry?: Partial<Record<string, number>>;
}) {
  const { openLog } = useLogSheet();

  function historyHref(category: string) {
    const params = new URLSearchParams();
    if (weekStart) params.set("week", weekStart);
    if (person && person !== "ALL") params.set("person", person);
    params.set("category", category);
    return `/budget/history?${params.toString()}`;
  }

  return (
    <section className="space-y-3">
      {showHousehold ? (
        <div className="fh-card p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Household
            </h2>
            <p className={cn("text-sm font-bold", TONE_TEXT[household.tone])}>
              {remainingLabel(household.remainingCents)}
            </p>
          </div>
          <Meter
            ratio={household.spentCents / Math.max(household.limitCents, 1)}
            tone={household.tone}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            <span className="font-bold text-foreground tabular-nums">
              {formatCents(household.spentCents)}
            </span>{" "}
            of {formatCents(household.limitCents)}
          </p>
        </div>
      ) : null}

      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {rows.map((row, index) => {
          const meta = CATEGORY_META[row.category];
          const Icon = meta.icon;
          const carried = carry?.[row.category] ?? 0;

          return (
            <motion.li
              key={row.category}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              className="fh-card relative overflow-hidden p-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-2xl",
                    meta.tint,
                    meta.color,
                  )}
                >
                  <Icon className="size-5" strokeWidth={2.4} aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {/* The title links to this category's history; the
                          quick-add button sits outside it so they never nest. */}
                      <Link
                        href={historyHref(row.category)}
                        className="group flex items-center gap-1 outline-none"
                      >
                        <h3 className="truncate text-sm font-bold tracking-tight">
                          {CATEGORY_LABELS[row.category]}
                        </h3>
                        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {formatCents(row.spentCents)} of{" "}
                        {formatCents(row.limitCents)}
                      </p>
                      {/* Make the banked or owed balance visible, rather than
                          silently folded into the limit above. */}
                      {carried ? (
                        <p
                          className={cn(
                            "mt-0.5 text-[11px] font-semibold tabular-nums",
                            carried > 0 ? "text-good" : "text-over",
                          )}
                        >
                          {carried > 0
                            ? `includes ${formatCents(carried)} rolled over`
                            : `${formatCents(Math.abs(carried))} carried from overspend`}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <p
                        className={cn(
                          "text-sm font-bold tabular-nums",
                          TONE_TEXT[row.tone],
                        )}
                      >
                        {remainingLabel(row.remainingCents)}
                      </p>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.88 }}
                        onClick={() => openLog(row.category)}
                        aria-label={`Add ${CATEGORY_LABELS[row.category]} expense`}
                        className="flex size-8 items-center justify-center rounded-full bg-muted text-foreground transition hover:bg-primary hover:text-primary-foreground"
                      >
                        <Plus className="size-4" strokeWidth={3} />
                      </motion.button>
                    </div>
                  </div>

                  <div className="mt-3">
                    <Meter ratio={row.ratio} tone={row.tone} delay={index * 0.04} />
                  </div>
                </div>
              </div>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}

function Meter({
  ratio,
  tone,
  delay = 0,
}: {
  ratio: number;
  tone: ProgressTone;
  delay?: number;
}) {
  const pct = Math.min(Math.max(ratio, 0) * 100, 100);
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-muted"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={cn("h-full rounded-full", TONE_BAR[tone])}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, delay, ease: "easeOut" }}
      />
    </div>
  );
}
