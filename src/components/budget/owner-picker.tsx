"use client";

import { cn } from "@/lib/utils";
import type { BudgetMember } from "@/lib/budget/types";

/**
 * Who an expense belongs to: the whole family — split evenly between the
 * members when one of them looks at their own budget — or one member.
 *
 * Abide had three fixed buttons for two people. A family can have any number
 * of members, so the options scroll horizontally once they stop fitting.
 */
export function OwnerPicker({
  members,
  value,
  onChange,
}: {
  members: BudgetMember[];
  /** "family" or a member id. */
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">
      <OwnerChip
        label="Whole family"
        active={value === "family"}
        onClick={() => onChange("family")}
      />
      {members.map((member) => (
        <OwnerChip
          key={member.id}
          label={member.name}
          color={member.color}
          active={value === member.id}
          onClick={() => onChange(member.id)}
        />
      ))}
    </div>
  );
}

function OwnerChip({
  label,
  color,
  active,
  onClick,
}: {
  label: string;
  color?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      style={active && color ? { backgroundColor: color, borderColor: color } : undefined}
      className={cn(
        "flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2.5 text-sm font-bold transition",
        active
          ? color
            ? "border-transparent text-white shadow-sm"
            : "border-primary bg-primary text-primary-foreground shadow-sm"
          : "border-border bg-muted text-muted-foreground hover:border-foreground/20",
      )}
    >
      {color ? (
        <span
          aria-hidden
          className={cn(
            "size-2.5 shrink-0 rounded-full",
            active ? "bg-white/80" : "",
          )}
          style={active ? undefined : { backgroundColor: color }}
        />
      ) : null}
      {label}
    </button>
  );
}
