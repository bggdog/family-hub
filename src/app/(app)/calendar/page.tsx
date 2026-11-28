import Link from "next/link";
import { db } from "@/db";
import { events } from "@/db/schema";
import { and, eq, gte, lte, asc } from "drizzle-orm";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parse,
  startOfMonth,
  subMonths,
} from "date-fns";
import { requireSession } from "@/lib/auth";
import { getFamilyData, resolveOwner } from "@/lib/data";
import { todayISO } from "@/lib/format";
import { createEventAction } from "../actions";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);

  const { month } = await searchParams;
  const anchor = month ? parse(month, "yyyy-MM", new Date()) : new Date();
  const monthStart = startOfMonth(anchor);
  const monthEnd = endOfMonth(anchor);
  const prevMonth = format(subMonths(anchor, 1), "yyyy-MM");
  const nextMonth = format(addMonths(anchor, 1), "yyyy-MM");

  const monthEvents = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.familyId, session.familyId),
        gte(events.date, format(monthStart, "yyyy-MM-dd")),
        lte(events.date, format(monthEnd, "yyyy-MM-dd"))
      )
    )
    .orderBy(asc(events.time));

  const eventsByDate = new Map<string, typeof monthEvents>();
  for (const e of monthEvents) {
    if (!eventsByDate.has(e.date)) eventsByDate.set(e.date, []);
    eventsByDate.get(e.date)!.push(e);
  }

  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlanks = getDay(monthStart);
  const today = todayISO();

  const ownerOptions = [
    { value: "family", label: "Whole family" },
    ...members.map((m) => ({ value: `member:${m.id}`, label: m.name })),
    ...children.map((c) => ({ value: `child:${c.id}`, label: c.name })),
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-wrap gap-7">
      <div className="flex-[999_1_700px] min-w-0">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h1 className="font-heading text-2xl sm:text-[26px] font-bold">{format(anchor, "MMMM yyyy")}</h1>
          <div className="flex items-center gap-2">
            <Link href={`/calendar?month=${prevMonth}`} className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center" aria-label="Previous month">‹</Link>
            <Link href="/calendar" className="px-4 py-2 rounded-xl border border-border bg-surface font-semibold text-xs">Today</Link>
            <Link href={`/calendar?month=${nextMonth}`} className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center" aria-label="Next month">›</Link>
          </div>
        </div>

        <div className="bg-surface border border-border rounded-[20px] shadow-sm p-5">
          <div className="grid grid-cols-7 gap-2 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="text-center text-xs font-bold text-ink-soft">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`b${i}`} />
            ))}
            {days.map((d) => {
              const iso = format(d, "yyyy-MM-dd");
              const dayEvents = eventsByDate.get(iso) ?? [];
              const isToday = iso === today;
              return (
                <div
                  key={iso}
                  className={`rounded-xl min-h-[96px] p-2 border flex flex-col gap-1 ${
                    isToday ? "border-coral border-2" : "border-[#F3ECE1]"
                  }`}
                >
                  <div className={`text-xs font-bold ${isToday ? "text-coral" : ""}`}>{format(d, "d")}</div>
                  {dayEvents.slice(0, 3).map((e) => {
                    const owner = resolveOwner(e.ownerType, e.ownerId, members, children);
                    return (
                      <div
                        key={e.id}
                        className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md truncate"
                        style={{ background: owner.color + "22", color: owner.color }}
                        title={e.title}
                      >
                        {e.title}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex-[1_1_300px] min-w-[280px] flex flex-col gap-6">
        <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
          <h2 className="font-heading text-base font-bold mb-4">Add an event</h2>
          <form action={createEventAction} className="flex flex-col gap-3">
            <input
              name="title"
              required
              placeholder="Event title"
              className="text-sm rounded-lg border border-border px-3 py-2.5 outline-none focus:border-coral"
            />
            <div className="flex gap-2">
              <input
                name="date"
                type="date"
                required
                defaultValue={today}
                className="flex-1 min-w-0 text-sm rounded-lg border border-border px-3 py-2.5 outline-none focus:border-coral"
              />
              <input
                name="time"
                type="time"
                className="flex-1 min-w-0 text-sm rounded-lg border border-border px-3 py-2.5 outline-none focus:border-coral"
              />
            </div>
            <select name="owner" className="text-sm rounded-lg border border-border px-3 py-2.5 outline-none focus:border-coral bg-white">
              {ownerOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <button className="rounded-lg bg-coral text-white font-bold text-sm py-2.5 mt-1">Add to calendar</button>
          </form>
        </div>

        <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
          <h2 className="font-heading text-base font-bold mb-3">Who&apos;s who</h2>
          <div className="flex flex-col gap-2.5">
            {members.map((m) => (
              <div key={m.id} className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: m.color }} />
                {m.name}
              </div>
            ))}
            {children.map((c) => (
              <div key={c.id} className="flex items-center gap-2 text-sm">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />
                {c.name}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
