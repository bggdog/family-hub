"use client";

import { WEEKDAY_INITIALS, WEEKDAY_NAMES } from "@/lib/tasks/recurrence";
import { cn } from "@/lib/utils";

/**
 * Picks the days of the week a task repeats on — Mondays and Wednesdays, say.
 *
 * Sunday is index 0 to match `Date.getUTCDay`, which is what the expansion
 * compares against, so no translation is needed between here and the rule.
 */
export function WeekdayPicker({
  value,
  onToggle,
  compact = false,
}: {
  value: number[];
  /** Receives the day that was tapped, not the whole new list. */
  onToggle: (day: number) => void;
  compact?: boolean;
}) {
  return (
    <div className="flex gap-1" role="group" aria-label="Days of the week">
      {WEEKDAY_INITIALS.map((initial, day) => {
        const active = value.includes(day);
        return (
          <button
            key={day}
            type="button"
            onClick={() => onToggle(day)}
            aria-pressed={active}
            aria-label={WEEKDAY_NAMES[day]}
            title={WEEKDAY_NAMES[day]}
            className={cn(
              "flex flex-1 items-center justify-center rounded-full border font-bold transition",
              compact ? "h-6 text-[10px]" : "h-8 text-xs",
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-foreground/25",
            )}
          >
            {initial}
          </button>
        );
      })}
    </div>
  );
}
