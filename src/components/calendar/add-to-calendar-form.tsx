"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, CheckSquare } from "lucide-react";
import { createEventAction, createTaskAction } from "@/app/(app)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FREQ_LABELS, TASK_FREQS } from "@/lib/tasks/recurrence";
import { WeekdayPicker } from "@/components/tasks/weekday-picker";
import { toggleWeekday } from "@/lib/tasks/recurrence";
import { cn } from "@/lib/utils";

type OwnerOption = { value: string; label: string };

/**
 * Adds either an event or a task to the calendar.
 *
 * They share a date, a time and an assignee, so one form covers both; picking
 * "Task" adds the repeat rule and nothing else. A task without a time shows up
 * on the day rather than at an hour.
 */
export function AddToCalendarForm({
  ownerOptions,
  defaultDate,
}: {
  ownerOptions: OwnerOption[];
  defaultDate: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<"event" | "task">("event");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("");
  const [owner, setOwner] = useState("family");
  const [repeat, setRepeat] = useState("none");
  const [endDate, setEndDate] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]);

  // A custom repeat with no days picked would never come round.
  const incomplete = repeat === "custom" && weekdays.length === 0;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!title.trim()) return;

    const fd = new FormData();
    fd.set("date", date);
    fd.set("time", time);
    fd.set("owner", owner);

    startTransition(async () => {
      if (kind === "task") {
        fd.set("label", title.trim());
        fd.set("repeat", repeat);
        if (repeat !== "none" && endDate) fd.set("endDate", endDate);
        if (repeat === "custom") {
          for (const day of weekdays) fd.append("weekdays", String(day));
        }
        await createTaskAction(fd);
      } else {
        fd.set("title", title.trim());
        await createEventAction(fd);
      }
      setTitle("");
      setTime("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="flex gap-1 rounded-xl bg-muted p-1">
        <KindTab
          icon={<CalendarDays className="size-3.5" />}
          label="Event"
          active={kind === "event"}
          onClick={() => setKind("event")}
        />
        <KindTab
          icon={<CheckSquare className="size-3.5" />}
          label="Task"
          active={kind === "task"}
          onClick={() => setKind("task")}
        />
      </div>

      <Input
        name="title"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={kind === "task" ? "Task name" : "Event title"}
        className="h-10 rounded-lg text-sm"
      />

      <div className="flex gap-2">
        <Input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="h-10 flex-1 min-w-0 rounded-lg text-sm"
        />
        <Input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="h-10 flex-1 min-w-0 rounded-lg text-sm"
        />
      </div>

      <select
        value={owner}
        onChange={(e) => setOwner(e.target.value)}
        className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary"
      >
        {ownerOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {kind === "task" ? `Assign to: ${o.label}` : o.label}
          </option>
        ))}
      </select>

      {kind === "task" && (
        <>
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:border-primary"
          >
            <option value="none">Does not repeat</option>
            {TASK_FREQS.map((freq) => (
              <option key={freq} value={freq}>
                {FREQ_LABELS[freq]}
              </option>
            ))}
          </select>

          {repeat === "custom" && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Repeats on
              </span>
              <WeekdayPicker
                value={weekdays}
                onToggle={(day) =>
                  setWeekdays((prev) => toggleWeekday(prev, day))
                }
              />
            </div>
          )}

          {repeat !== "none" && (
            <label className="flex flex-col gap-1 text-[11px] font-semibold text-muted-foreground">
              Until (optional)
              <Input
                type="date"
                value={endDate}
                min={date}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 rounded-lg text-sm"
              />
            </label>
          )}
        </>
      )}

      <Button
        type="submit"
        disabled={pending || !title.trim() || incomplete}
        className="mt-1 h-10 rounded-lg text-sm font-bold"
      >
        {pending ? "Adding…" : kind === "task" ? "Add task" : "Add to calendar"}
      </Button>
    </form>
  );
}

function KindTab({
  icon,
  label,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition",
        active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
