"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { formatTime } from "@/lib/format";
import { createEventAction } from "../../app/(app)/actions";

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

export type TimeGridDay = {
  iso: string;
  isToday: boolean;
  weekdayLabel: string;
  dayNumber: string;
  events: TimeGridEvent[];
};

type OwnerOption = { value: string; label: string };

type Drag = { dayIndex: number; pointerId: number; startY: number; currentY: number };
type Draft = { dayIndex: number; date: string; startMin: number; endMin: number; top: number };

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
    fd.set("title", title.trim());
    fd.set("date", draft.date);
    fd.set("time", minutesToTime(draft.startMin));
    fd.set("owner", owner);
    try {
      await createEventAction(fd);
    } finally {
      setSubmitting(false);
      setDraft(null);
      router.refresh();
    }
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

      {days.some((d) => d.events.some((e) => !e.time)) && (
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
              className={`flex-1 min-w-0 relative touch-none cursor-crosshair ${i > 0 ? "border-l border-border" : ""}`}
              style={{ height: GRID_HEIGHT, background: day.isToday ? "#FDEEE9" : undefined }}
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
                  <input
                    ref={titleInputRef}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Event title"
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
                  <div className="flex gap-1.5 mt-0.5">
                    <button
                      type="submit"
                      disabled={!title.trim() || submitting}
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
