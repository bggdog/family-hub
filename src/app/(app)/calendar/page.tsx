import Link from "next/link";
import { db } from "@/db";
import { events } from "@/db/schema";
import { and, eq, gte, lte, asc } from "drizzle-orm";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  isSameDay,
  parse,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";
import { requireSession } from "@/lib/auth";
import { getFamilyData, resolveOwner } from "@/lib/data";
import { formatTime, todayISO } from "@/lib/format";
import { createEventAction } from "../actions";

type ViewMode = "month" | "week" | "day";
type EventRow = typeof events.$inferSelect;

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; view?: string; date?: string }>;
}) {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);

  const { month, view, date } = await searchParams;
  const activeView: ViewMode = view === "week" || view === "day" ? view : "month";
  const today = todayISO();
  const anchorDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? parseISO(date) : new Date();

  const ownerOptions = [
    { value: "family", label: "Whole family" },
    ...members.map((m) => ({ value: `member:${m.id}`, label: m.name })),
    ...children.map((c) => ({ value: `child:${c.id}`, label: c.name })),
  ];

  // ---- Compute the visible range + nav links for the active view ----
  let rangeStart: Date;
  let rangeEnd: Date;
  let heading: string;
  let prevHref: string;
  let nextHref: string;
  let todayHref: string;

  const monthAnchor = month ? parse(month, "yyyy-MM", new Date()) : new Date();

  if (activeView === "week") {
    rangeStart = startOfWeek(anchorDate);
    rangeEnd = endOfWeek(anchorDate);
    heading = `${format(rangeStart, "MMM d")} – ${format(rangeEnd, "MMM d, yyyy")}`;
    prevHref = `/calendar?view=week&date=${format(subDays(rangeStart, 7), "yyyy-MM-dd")}`;
    nextHref = `/calendar?view=week&date=${format(addDays(rangeStart, 7), "yyyy-MM-dd")}`;
    todayHref = `/calendar?view=week&date=${today}`;
  } else if (activeView === "day") {
    rangeStart = anchorDate;
    rangeEnd = anchorDate;
    heading = format(anchorDate, "EEEE, MMMM d");
    prevHref = `/calendar?view=day&date=${format(subDays(anchorDate, 1), "yyyy-MM-dd")}`;
    nextHref = `/calendar?view=day&date=${format(addDays(anchorDate, 1), "yyyy-MM-dd")}`;
    todayHref = `/calendar?view=day&date=${today}`;
  } else {
    rangeStart = startOfMonth(monthAnchor);
    rangeEnd = endOfMonth(monthAnchor);
    heading = format(monthAnchor, "MMMM yyyy");
    prevHref = `/calendar?view=month&month=${format(subMonths(monthAnchor, 1), "yyyy-MM")}`;
    nextHref = `/calendar?view=month&month=${format(addMonths(monthAnchor, 1), "yyyy-MM")}`;
    todayHref = `/calendar?view=month`;
  }

  const rangeEvents = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.familyId, session.familyId),
        gte(events.date, format(rangeStart, "yyyy-MM-dd")),
        lte(events.date, format(rangeEnd, "yyyy-MM-dd"))
      )
    )
    .orderBy(asc(events.time));

  const eventsByDate = new Map<string, EventRow[]>();
  for (const e of rangeEvents) {
    if (!eventsByDate.has(e.date)) eventsByDate.set(e.date, []);
    eventsByDate.get(e.date)!.push(e);
  }

  const viewTabs: { key: ViewMode; label: string; href: string }[] = [
    { key: "month", label: "Month", href: "/calendar?view=month" },
    { key: "week", label: "Week", href: `/calendar?view=week&date=${today}` },
    { key: "day", label: "Day", href: `/calendar?view=day&date=${today}` },
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-wrap gap-7">
      <div className="flex-[999_1_700px] min-w-0">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h1 className="font-heading text-2xl sm:text-[26px] font-bold">{heading}</h1>
          <div className="flex items-center gap-2">
            <Link href={prevHref} className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center" aria-label="Previous">‹</Link>
            <Link href={todayHref} className="px-4 py-2 rounded-xl border border-border bg-surface font-semibold text-xs">Today</Link>
            <Link href={nextHref} className="w-9 h-9 rounded-xl border border-border bg-surface flex items-center justify-center" aria-label="Next">›</Link>
          </div>
        </div>

        <div className="flex gap-1.5 mb-5 bg-[#F3ECE1] rounded-xl p-1 w-fit">
          {viewTabs.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                activeView === t.key ? "bg-white text-ink shadow-sm" : "text-ink-soft"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>

        {activeView === "month" && (
          <MonthGrid
            monthStart={rangeStart}
            monthEnd={rangeEnd}
            eventsByDate={eventsByDate}
            today={today}
            members={members}
            kids={children}
          />
        )}

        {activeView === "week" && (
          <WeekGrid
            weekStart={rangeStart}
            eventsByDate={eventsByDate}
            today={today}
            members={members}
            kids={children}
          />
        )}

        {activeView === "day" && (
          <DayAgenda
            day={anchorDate}
            dayEvents={eventsByDate.get(format(anchorDate, "yyyy-MM-dd")) ?? []}
            members={members}
            kids={children}
          />
        )}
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
                defaultValue={activeView === "month" ? today : format(anchorDate, "yyyy-MM-dd")}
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

type Member = { id: string; name: string; color: string; email: string; role: string; familyId: string; createdAt: Date };
type Child = { id: string; name: string; color: string; birthday: string | null; notes: string | null; sortOrder: string; familyId: string; createdAt: Date };

function MonthGrid({
  monthStart,
  monthEnd,
  eventsByDate,
  today,
  members,
  kids,
}: {
  monthStart: Date;
  monthEnd: Date;
  eventsByDate: Map<string, EventRow[]>;
  today: string;
  members: Member[];
  kids: Child[];
}) {
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const leadingBlanks = getDay(monthStart);
  const weekdayLabels: [string, string][] = [
    ["S", "Sun"],
    ["M", "Mon"],
    ["T", "Tue"],
    ["W", "Wed"],
    ["T", "Thu"],
    ["F", "Fri"],
    ["S", "Sat"],
  ];

  return (
    <div className="bg-surface border border-border rounded-[20px] shadow-sm p-2 sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
        {weekdayLabels.map(([short, full]) => (
          <div key={full} className="text-center text-[11px] sm:text-xs font-bold text-ink-soft">
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{full}</span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`b${i}`} />
        ))}
        {days.map((d) => {
          const iso = format(d, "yyyy-MM-dd");
          const dayEvents = eventsByDate.get(iso) ?? [];
          const isToday = iso === today;
          return (
            <Link
              key={iso}
              href={`/calendar?view=day&date=${iso}`}
              className={`rounded-xl min-h-[52px] sm:min-h-[96px] p-1 sm:p-2 border flex flex-col gap-0.5 sm:gap-1 ${
                isToday ? "border-coral border-2" : "border-[#F3ECE1]"
              }`}
            >
              <div className={`text-[11px] sm:text-xs font-bold ${isToday ? "text-coral" : ""}`}>{format(d, "d")}</div>

              {/* Mobile: compact colored dots instead of text (cells are too narrow for labels) */}
              {dayEvents.length > 0 && (
                <div className="flex sm:hidden flex-wrap gap-0.5 mt-auto">
                  {dayEvents.slice(0, 4).map((e) => {
                    const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
                    return <span key={e.id} className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: owner.color }} />;
                  })}
                  {dayEvents.length > 4 && <span className="text-[8px] leading-none text-ink-soft font-bold">+{dayEvents.length - 4}</span>}
                </div>
              )}

              {/* Tablet/desktop: full event titles as before */}
              <div className="hidden sm:flex sm:flex-col sm:gap-1">
                {dayEvents.slice(0, 3).map((e) => {
                  const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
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
                {dayEvents.length > 3 && (
                  <div className="text-[10px] text-ink-soft font-semibold px-1.5">+{dayEvents.length - 3} more</div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function WeekGrid({
  weekStart,
  eventsByDate,
  today,
  members,
  kids,
}: {
  weekStart: Date;
  eventsByDate: Map<string, EventRow[]>;
  today: string;
  members: Member[];
  kids: Child[];
}) {
  const days = eachDayOfInterval({ start: weekStart, end: endOfWeek(weekStart) });

  return (
    <div className="bg-surface border border-border rounded-[20px] shadow-sm p-5">
      <div className="grid grid-cols-7 gap-2">
        {days.map((d) => {
          const iso = format(d, "yyyy-MM-dd");
          const dayEvents = eventsByDate.get(iso) ?? [];
          const isToday = iso === today;
          return (
            <div
              key={iso}
              className={`rounded-xl min-h-[280px] p-2 border flex flex-col gap-1.5 ${
                isToday ? "border-coral border-2" : "border-[#F3ECE1]"
              }`}
            >
              <div className="text-center mb-1">
                <div className="text-[10px] font-bold text-ink-soft uppercase">{format(d, "EEE")}</div>
                <div className={`text-sm font-bold ${isToday ? "text-coral" : ""}`}>{format(d, "d")}</div>
              </div>
              {dayEvents.length === 0 && <div className="text-[10.5px] text-ink-soft text-center mt-2">—</div>}
              {dayEvents.map((e) => {
                const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
                return (
                  <div
                    key={e.id}
                    className="text-[10.5px] font-semibold px-1.5 py-1 rounded-md"
                    style={{ background: owner.color + "22", color: owner.color }}
                    title={e.title}
                  >
                    {e.time && <div className="text-[9px] opacity-80">{formatTime(e.time)}</div>}
                    <div className="truncate">{e.title}</div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DayAgenda({
  day,
  dayEvents,
  members,
  kids,
}: {
  day: Date;
  dayEvents: EventRow[];
  members: Member[];
  kids: Child[];
}) {
  const isToday = isSameDay(day, new Date());
  const timed = dayEvents.filter((e) => e.time);
  const allDay = dayEvents.filter((e) => !e.time);

  return (
    <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
      {isToday && <div className="text-xs font-bold text-coral mb-3">Today</div>}

      {allDay.length > 0 && (
        <div className="mb-4 flex flex-col gap-2">
          {allDay.map((e) => {
            const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
            return (
              <div key={e.id} className="flex items-center gap-3 py-2 px-3 rounded-lg" style={{ background: owner.color + "15" }}>
                <span className="text-[11px] font-bold uppercase tracking-wide" style={{ color: owner.color }}>All day</span>
                <span className="text-sm font-semibold flex-1">{e.title}</span>
                <span className="text-xs font-semibold" style={{ color: owner.color }}>{owner.name}</span>
              </div>
            );
          })}
        </div>
      )}

      {timed.length === 0 && allDay.length === 0 && (
        <p className="text-sm text-ink-soft py-8 text-center">Nothing on the calendar for this day yet.</p>
      )}

      <div className="flex flex-col">
        {timed.map((e) => {
          const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
          return (
            <div key={e.id} className="flex gap-4 py-3.5 border-t border-[#F3ECE1] first:border-t-0 items-start">
              <div className="w-20 shrink-0 text-[13px] font-semibold text-ink-soft pt-0.5">{formatTime(e.time)}</div>
              <div className="w-1 self-stretch rounded-full" style={{ background: owner.color }} />
              <div className="flex-1">
                <div className="text-[14.5px] font-semibold">{e.title}</div>
                <div className="text-xs font-semibold mt-0.5" style={{ color: owner.color }}>{owner.name}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
