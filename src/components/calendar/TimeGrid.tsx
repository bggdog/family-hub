"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTime } from "@/lib/format";
import {
  createEventAction,
  createTaskAction,
  toggleTaskOccurrenceAction,
  toggleTodoAction,
} from "../../app/(app)/actions";
import { FREQ_LABELS, TASK_FREQS } from "@/lib/tasks/recurrence";
import { WeekdayPicker } from "@/components/tasks/weekday-picker";
import { TaskDeleteButton } from "@/components/tasks/task-delete-button";
import { toggleWeekday } from "@/lib/tasks/recurrence";
import { Check, Repeat } from "lucide-react";

const HOUR_HEIGHT = 48; // px per hour
const TOTAL_HOURS = 24;
const GRID_HEIGHT = HOUR_HEIGHT * TOTAL_HOURS;
const VIEWPORT_HEIGHT = 560; // visible scroll height

export type TimeGridEvent = {
  id: string;
  title: string;
  time: string | null;
  ownerColor: string;
  ownerName: string;
};

/** A task as it falls on one day — a dated to-do, or one date of a series. */
export type TimeGridTask = {
  key: string;
  kind: "todo" | "series";
  id: string;
  label: string;
  time: string | null;
  done: boolean;
  ownerColor: string;
  ownerName: string;
  /** Set when the task repeats, for the little repeat marker. */
  freq: string | null;
};

export type TimeGridDay = {
  iso: string;
  isToday: boolean;
  weekdayLabel: string;
  dayNumber: string;
  events: TimeGridEvent[];
  tasks: TimeGridTask[];
};

type OwnerOption = { value: string; label: string };

type Drag = { dayIndex: number; pointerId: number; startY: number; currentY: number };
type Draft = { dayIndex: number; date: string; startMin: number; endMin: number; top: number };
/** What a dragged-out block becomes when it is saved. */
type DraftKind = "event" | "task";

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => parseInt(n, 10));
  return (h || 0) * 60 + (m || 0);
}

function minutesToTime(totalMinutes: number): string {
  const m = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function formatHourLabel(h: number): string {
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${period}`;
}

function snapMinutes(y: number): number {
  const totalMin = (y / HOUR_HEIGHT) * 60;
  return Math.max(0, Math.min(1440 - 15, Math.round(totalMin / 15) * 15));
}

export default function TimeGrid({
  days,
  ownerOptions,
  showDayHeaders,
}: {
  days: TimeGridDay[];
  ownerOptions: OwnerOption[];
  showDayHeaders: boolean;
}) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const columnRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [nowMinutes, setNowMinutes] = useState<number | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("family");
  const [kind, setKind] = useState<DraftKind>("event");
  const [repeat, setRepeat] = useState("none");
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // Current time is only knowable on the client; computing it here (rather than
    // during render) avoids a server/client hydration mismatch.
    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client-only read, not a render loop
    setNowMinutes(minutes);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = Math.max(0, (minutes / 60) * HOUR_HEIGHT - 160);
    }
  }, []);

  useEffect(() => {
    if (draft) titleInputRef.current?.focus();
  }, [draft]);

  useEffect(() => {
    if (!draft) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDraft(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [draft]);

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>, dayIndex: number) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const col = columnRefs.current[dayIndex];
    if (!col) return;
    setDraft(null);
    const rect = col.getBoundingClientRect();
    const y = Math.max(0, Math.min(GRID_HEIGHT, e.clientY - rect.top));
    col.setPointerCapture(e.pointerId);
    setDrag({ dayIndex, pointerId: e.pointerId, startY: y, currentY: y });
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>, dayIndex: number) {
    setDrag((d) => {
      if (!d || d.dayIndex !== dayIndex || d.pointerId !== e.pointerId) return d;
      const col = columnRefs.current[dayIndex];
      if (!col) return d;
      const rect = col.getBoundingClientRect();
      const y = Math.max(0, Math.min(GRID_HEIGHT, e.clientY - rect.top));
      return { ...d, currentY: y };
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>, dayIndex: number) {
    const col = columnRefs.current[dayIndex];
    setDrag((d) => {
      if (!d || d.dayIndex !== dayIndex || d.pointerId !== e.pointerId) return d;
      col?.releasePointerCapture(e.pointerId);
      const rawStart = Math.min(d.startY, d.currentY);
      const rawEnd = Math.max(d.startY, d.currentY);
      const startMin = snapMinutes(rawStart);
      let endMin = snapMinutes(rawEnd);
      if (endMin - startMin < 15) endMin = Math.min(1440, startMin + 30);
      const day = days[dayIndex];
      setDraft({ dayIndex, date: day.iso, startMin, endMin, top: (startMin / 60) * HOUR_HEIGHT });
      setTitle("");
      setOwner("family");
      return null;
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!draft || !title.trim() || submitting) return;
    setSubmitting(true);

    const fd = new FormData();
    fd.set("date", draft.date);
    fd.set("time", minutesToTime(draft.startMin));
    fd.set("owner", owner);

    try {
      if (kind === "task") {
        // Tasks carry a label and an optional repeat; events have neither.
        fd.set("label", title.trim());
        fd.set("repeat", repeat);
        if (repeat === "custom") {
          for (const day of weekdays) fd.append("weekdays", String(day));
        }
        await createTaskAction(fd);
      } else {
        fd.set("title", title.trim());
        await createEventAction(fd);
      }
    } finally {
      setSubmitting(false);
      setDraft(null);
      setRepeat("none");
      setWeekdays([]);
      router.refresh();
    }
  }

  /** Ticks a task off straight from the grid, without leaving the calendar. */
  async function toggleTask(task: TimeGridTask, date: string) {
    const fd = new FormData();
    fd.set("done", String(task.done));
    if (task.kind === "series") {
      fd.set("seriesId", task.id);
      fd.set("date", date);
      await toggleTaskOccurrenceAction(fd);
    } else {
      fd.set("id", task.id);
      await toggleTodoAction(fd);
    }
    router.refresh();
  }

  return (
    <div className="fh-card overflow-hidden">
      {showDayHeaders && (
        <div className="flex border-b border-border">
          <div className="w-11 sm:w-14 shrink-0" />
          {days.map((day, i) => (
            <div
              key={day.iso}
              className={`flex-1 min-w-0 text-center py-2 ${i > 0 ? "border-l border-border" : ""}`}
            >
              <div className="text-[9px] sm:text-[10px] font-bold text-muted-foreground uppercase">{day.weekdayLabel}</div>
              <div className={`text-xs sm:text-sm font-bold ${day.isToday ? "text-primary" : ""}`}>{day.dayNumber}</div>
            </div>
          ))}
        </div>
      )}

      {days.some(
        (d) =>
          d.events.some((e) => !e.time) || d.tasks.some((t) => !t.time),
      ) && (
        <div className="flex border-b border-border">
          <div className="w-11 sm:w-14 shrink-0 flex items-center justify-end pr-1.5 sm:pr-2 text-[8px] sm:text-[9px] text-muted-foreground font-semibold">
            All day
          </div>
          {days.map((day, i) => (
            <div
              key={day.iso}
              className={`flex-1 min-w-0 p-1 flex flex-col gap-1 ${i > 0 ? "border-l border-border" : ""}`}
            >
              {day.events
                .filter((e) => !e.time)
                .map((e) => (
                  <div
                    key={e.id}
                    className="text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-md truncate"
                    style={{ background: e.ownerColor + "22", color: e.ownerColor }}
                    title={e.title}
                  >
                    {e.title}
                  </div>
                ))}

              {/* Undated-in-the-day tasks sit here too, tickable in place. */}
              {day.tasks
                .filter((t) => !t.time)
                .map((task) => (
                  <div
                    key={task.key}
                    className="group/task flex items-center gap-1 rounded-md border border-dashed px-1 py-0.5"
                    style={{ borderColor: task.ownerColor, color: task.ownerColor }}
                  >
                    <button
                      type="button"
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={() => toggleTask(task, day.iso)}
                      title={`${task.label} · ${task.ownerName}`}
                      className="flex min-w-0 flex-1 items-center gap-1 text-left"
                    >
                      <span
                        className="flex size-2.5 shrink-0 items-center justify-center rounded-[3px] border"
                        style={{
                          borderColor: task.ownerColor,
                          background: task.done ? task.ownerColor : "transparent",
                        }}
                      >
                        {task.done ? (
                          <Check className="size-2 text-white" strokeWidth={4} />
                        ) : null}
                      </span>
                      <span
                        className={`truncate text-[9px] font-bold sm:text-[10px] ${task.done ? "line-through opacity-60" : ""}`}
                      >
                        {task.label}
                      </span>
                    </button>
                    <TaskDeleteButton
                      kind={task.kind}
                      id={task.id}
                      label={task.label}
                      iconClassName="size-2.5"
                      className="opacity-0 focus-visible:opacity-100 group-hover/task:opacity-100"
                    />
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}

      <div ref={scrollRef} className="overflow-y-auto scrollbar-none" style={{ height: VIEWPORT_HEIGHT }}>
        <div className="flex relative" style={{ height: GRID_HEIGHT }}>
          <div className="w-11 sm:w-14 shrink-0 relative">
            {Array.from({ length: TOTAL_HOURS }).map((_, h) => (
              <div
                key={h}
                className="absolute right-1.5 sm:right-2 text-[9px] sm:text-[10px] text-muted-foreground font-semibold"
                style={{ top: h * HOUR_HEIGHT - 6 }}
              >
                {h === 0 ? "" : formatHourLabel(h)}
              </div>
            ))}
          </div>

          {days.map((day, i) => (
            <div
              key={day.iso}
              ref={(el) => {
                columnRefs.current[i] = el;
              }}
              onPointerDown={(e) => handlePointerDown(e, i)}
              onPointerMove={(e) => handlePointerMove(e, i)}
              onPointerUp={(e) => handlePointerUp(e, i)}
              className={`flex-1 min-w-0 relative touch-none cursor-crosshair ${i > 0 ? "border-l border-border" : ""} ${day.isToday ? "bg-accent/50" : ""}`}
              style={{ height: GRID_HEIGHT }}
            >
              {Array.from({ length: TOTAL_HOURS }).map((_, h) => (
                <div
                  key={h}
                  className="absolute left-0 right-0 border-t border-border pointer-events-none"
                  style={{ top: h * HOUR_HEIGHT }}
                />
              ))}

              {day.isToday && nowMinutes !== null && (
                <div
                  className="absolute left-0 right-0 z-10 pointer-events-none flex items-center"
                  style={{ top: (nowMinutes / 60) * HOUR_HEIGHT }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-primary -ml-0.5 shrink-0" />
                  <div className="h-[2px] bg-primary flex-1" />
                </div>
              )}

              {day.events
                .filter((e) => e.time)
                .map((e) => {
                  const top = (parseTimeToMinutes(e.time!) / 60) * HOUR_HEIGHT;
                  return (
                    <div
                      key={e.id}
                      onPointerDown={(ev) => ev.stopPropagation()}
                      className="absolute left-0.5 right-0.5 sm:left-1 sm:right-1 rounded-md px-1.5 py-1 overflow-hidden z-[5]"
                      style={{
                        top,
                        height: 44,
                        background: e.ownerColor + "22",
                        color: e.ownerColor,
                        borderLeft: `3px solid ${e.ownerColor}`,
                      }}
                      title={e.title}
                    >
                      <div className="text-[9px] font-bold opacity-80 leading-none">{formatTime(e.time)}</div>
                      <div className="text-[11px] font-semibold leading-tight truncate">{e.title}</div>
                    </div>
                  );
                })}

              {day.tasks
                .filter((t) => t.time)
                .map((task) => {
                  const top = (parseTimeToMinutes(task.time!) / 60) * HOUR_HEIGHT;
                  return (
                    <div
                      key={task.key}
                      className="group/task absolute left-0.5 right-0.5 z-[5] flex items-start gap-1 overflow-hidden rounded-md border border-dashed bg-card/80 px-1 py-1 sm:left-1 sm:right-1"
                      style={{ top, height: 40, borderColor: task.ownerColor }}
                    >
                      <button
                        type="button"
                        onPointerDown={(ev) => ev.stopPropagation()}
                        onClick={() => toggleTask(task, day.iso)}
                        title={`${task.label} · ${task.ownerName}`}
                        className="flex min-w-0 flex-1 items-start gap-1 text-left"
                      >
                      <span
                        className="mt-0.5 flex size-3 shrink-0 items-center justify-center rounded-[4px] border"
                        style={{
                          borderColor: task.ownerColor,
                          background: task.done ? task.ownerColor : "transparent",
                        }}
                      >
                        {task.done ? (
                          <Check className="size-2 text-white" strokeWidth={4} />
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className="block text-[9px] font-bold leading-none opacity-80"
                          style={{ color: task.ownerColor }}
                        >
                          {formatTime(task.time)}
                        </span>
                        <span
                          className={`block truncate text-[11px] font-semibold leading-tight ${task.done ? "line-through opacity-60" : ""}`}
                          style={{ color: task.ownerColor }}
                        >
                          {task.label}
                        </span>
                      </span>
                      </button>
                      {task.freq ? (
                        <Repeat
                          className="mt-0.5 size-2.5 shrink-0 opacity-70"
                          style={{ color: task.ownerColor }}
                        />
                      ) : null}
                      <TaskDeleteButton
                        kind={task.kind}
                        id={task.id}
                        label={task.label}
                        iconClassName="size-3"
                        className="mt-0.5 opacity-0 focus-visible:opacity-100 group-hover/task:opacity-100"
                      />
                    </div>
                  );
                })}

              {drag && drag.dayIndex === i && (
                <div
                  className="absolute left-0.5 right-0.5 rounded-lg border border-primary pointer-events-none z-10 flex items-start justify-center"
                  style={{
                    top: Math.min(drag.startY, drag.currentY),
                    height: Math.max(4, Math.abs(drag.currentY - drag.startY)),
                    background: "#F2785C33",
                  }}
                >
                  <span className="text-[10px] font-bold text-primary mt-0.5">
                    {formatTime(minutesToTime(snapMinutes(Math.min(drag.startY, drag.currentY))))}
                  </span>
                </div>
              )}

              {draft && draft.dayIndex === i && (
                <form
                  onSubmit={handleCreate}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="absolute z-20 left-0.5 right-0.5 sm:right-auto sm:w-56 bg-card border-2 border-primary rounded-xl shadow-lg p-2.5 flex flex-col gap-1.5"
                  style={{ top: Math.max(0, draft.top) }}
                >
                  <div className="text-[10px] font-bold text-primary">
                    {formatTime(minutesToTime(draft.startMin))} – {formatTime(minutesToTime(draft.endMin))}
                  </div>

                  {/* The same dragged block can become either thing. */}
                  <div className="flex gap-1 rounded-lg bg-muted p-0.5">
                    {(["event", "task"] as DraftKind[]).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setKind(option)}
                        aria-pressed={kind === option}
                        className={`flex-1 rounded-md py-1 text-[10px] font-bold capitalize transition ${
                          kind === option
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground"
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>

                  <input
                    ref={titleInputRef}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={kind === "task" ? "Task name" : "Event title"}
                    className="text-sm rounded-lg border border-border px-2 py-1.5 outline-none focus:border-primary"
                  />
                  <select
                    value={owner}
                    onChange={(e) => setOwner(e.target.value)}
                    className="text-xs rounded-lg border border-border px-2 py-1.5 outline-none focus:border-primary bg-card"
                  >
                    {ownerOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {kind === "task" && (
                    <select
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value)}
                      className="text-xs rounded-lg border border-border px-2 py-1.5 outline-none focus:border-primary bg-card"
                    >
                      <option value="none">Does not repeat</option>
                      {TASK_FREQS.map((freq) => (
                        <option key={freq} value={freq}>
                          {FREQ_LABELS[freq]}
                        </option>
                      ))}
                    </select>
                  )}

                  {kind === "task" && repeat === "custom" && (
                    <WeekdayPicker
                      value={weekdays}
                      onToggle={(day) =>
                        setWeekdays((prev) => toggleWeekday(prev, day))
                      }
                      compact
                    />
                  )}

                  <div className="flex gap-1.5 mt-0.5">
                    <button
                      type="submit"
                      disabled={
                        !title.trim() ||
                        submitting ||
                        (kind === "task" && repeat === "custom" && weekdays.length === 0)
                      }
                      className="flex-1 rounded-lg bg-primary text-primary-foreground font-bold text-xs py-1.5 disabled:opacity-50"
                    >
                      {submitting ? "Adding…" : "Add"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft(null)}
                      className="px-2.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground"
                    >
                      ✕
                    </button>
                  </div>
                </form>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
