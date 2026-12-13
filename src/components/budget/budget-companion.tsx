"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Couple } from "@/components/budget/companion/couple";
import type { CompanionMood } from "@/lib/budget/companion";
import type { ProgressTone } from "@/lib/budget/budget";
import { formatCents } from "@/lib/budget/money";
import { cn } from "@/lib/utils";

const TONE_TEXT: Record<ProgressTone, string> = {
  green: "text-good",
  yellow: "text-warn",
  red: "text-over",
};

const MOOD_WASH: Record<CompanionMood, string> = {
  cheer: "from-good-soft",
  snack: "from-warn-soft",
  calm: "from-warn-soft",
  shock: "from-over-soft",
  wake: "from-coral-soft",
};

export function BudgetCompanion({
  mood,
  eyebrow,
  caption,
  tone,
  remainingCents,
  spentCents,
  limitCents,
  /** Name of the member being viewed, or null for the whole family. */
  memberName = null,
}: {
  mood: CompanionMood;
  eyebrow: string;
  caption: string;
  tone: ProgressTone;
  remainingCents: number;
  spentCents: number;
  limitCents: number;
  memberName?: string | null;
}) {
  const over = remainingCents < 0;
  const pct = Math.min((spentCents / Math.max(limitCents, 1)) * 100, 100);

  const scopeLabel = memberName
    ? over
      ? `${memberName} is over by`
      : `Left for ${memberName}`
    : over
      ? "Over budget by"
      : "Left to spend";

  return (
    <section className="fh-card fh-card-lg relative overflow-hidden">
      {/* Mood-tinted wash so the card itself reacts to the week */}
      <div
        className={cn(
          "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-80 transition-colors duration-700",
          MOOD_WASH[mood],
        )}
      />

      <div className="relative flex items-stretch gap-1 p-5 pb-4">
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <AnimatePresence mode="wait">
              <motion.p
                key={eyebrow}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  "text-[10px] font-bold uppercase tracking-[0.2em]",
                  TONE_TEXT[tone],
                )}
              >
                {eyebrow}
              </motion.p>
            </AnimatePresence>

            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {scopeLabel}
            </p>
            <p
              className={cn(
                "font-heading text-4xl font-extrabold leading-none tracking-tight tabular-nums",
                over ? "text-over" : "text-foreground",
              )}
            >
              {formatCents(Math.abs(remainingCents))}
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.p
              key={caption}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-3 max-w-[26ch] text-[13px] font-medium leading-snug text-muted-foreground"
            >
              {caption}
            </motion.p>
          </AnimatePresence>
        </div>

        <div className="relative w-[46%] max-w-[220px] shrink-0 self-end">
          <AnimatePresence mode="wait">
            <motion.div
              key={mood}
              initial={{ opacity: 0, scale: 0.9, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 8 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
            >
              <Couple mood={mood} className="h-auto w-full" />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Week meter along the bottom edge */}
      <div className="relative px-5 pb-5">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <motion.div
            className={cn(
              "h-full rounded-full",
              tone === "green"
                ? "bg-good"
                : tone === "yellow"
                  ? "bg-warn"
                  : "bg-over",
            )}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          />
        </div>
        <p className="mt-2 text-[11px] font-medium text-muted-foreground">
          <span className="font-bold text-foreground tabular-nums">
            {formatCents(spentCents)}
          </span>{" "}
          of {formatCents(limitCents)} spent this week
          {memberName ? " · their share" : null}
        </p>
      </div>
    </section>
  );
}
