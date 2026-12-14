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
  parse,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from "date-fns";
import { requireSession } from "@/lib/auth";
import { getFamilyData, resolveOwner } from "@/lib/data";
import { todayISO } from "@/lib/format";
import TimeGrid, { type TimeGridDay, type TimeGridTask } from "@/components/calendar/TimeGrid";
import { AddToCalendarForm } from "@/components/calendar/add-to-calendar-form";
import { loadTasksInRange, type TaskOccurrence } from "@/lib/tasks/store";
import { Check, Repeat } from "lucide-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { panelCardSm } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
  const anchorDate =
    date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? parseISO(date) : parseISO(today);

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

  const monthAnchor = month ? parse(month, "yyyy-MM", new Date()) : parseISO(today);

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

  // Tasks share the grid with events: dated to-dos plus every occurrence a
  // repeating task falls on inside this range.
  const rangeTasks = await loadTasksInRange(
    session.familyId,
    format(rangeStart, "yyyy-MM-dd"),
    format(rangeEnd, "yyyy-MM-dd"),
  );

  const tasksByDate = new Map<string, TaskOccurrence[]>();
  for (const t of rangeTasks) {
    if (!tasksByDate.has(t.date)) tasksByDate.set(t.date, []);
    tasksByDate.get(t.date)!.push(t);
  }

  const toGridTask = (task: TaskOccurrence): TimeGridTask => {
    const owner = resolveOwner(task.ownerType, task.ownerId, members, children);
    return {
      key: task.key,
      kind: task.kind,
      id: task.id,
      label: task.label,
      time: task.time,
      done: task.done,
      freq: task.freq,
      ownerColor: owner.color,
      ownerName: owner.name,
    };
  };

  const viewTabs: { key: ViewMode; label: string; href: string }[] = [
    { key: "month", label: "Month", href: "/calendar?view=month" },
    { key: "week", label: "Week", href: `/calendar?view=week&date=${today}` },
    { key: "day", label: "Day", href: `/calendar?view=day&date=${today}` },
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-wrap gap-7">
      <div className="flex-[999_1_700px] lg:flex-[999_1_460px] xl:flex-[999_1_700px] min-w-0">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h1 className="font-heading text-2xl sm:text-[26px] font-bold">{heading}</h1>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="icon" className="size-9 rounded-xl">
              <Link href={prevHref} aria-label="Previous">
                <ChevronLeft className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-9 rounded-xl px-4 text-xs font-semibold">
              <Link href={todayHref}>Today</Link>
            </Button>
            <Button asChild variant="outline" size="icon" className="size-9 rounded-xl">
              <Link href={nextHref} aria-label="Next">
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="flex gap-1.5 mb-5 bg-muted rounded-xl p-1 w-fit">
          {viewTabs.map((t) => (
            <Link
              key={t.key}
              href={t.href}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-bold transition-colors",
                activeView === t.key
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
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
            tasksByDate={tasksByDate}
            today={today}
            members={members}
            kids={children}
          />
        )}

        {activeView === "week" && (
          <TimeGrid
            days={eachDayOfInterval({ start: rangeStart, end: endOfWeek(rangeStart) }).map((d): TimeGridDay => {
              const iso = format(d, "yyyy-MM-dd");
              return {
                iso,
                isToday: iso === today,
                weekdayLabel: format(d, "EEE"),
                dayNumber: format(d, "d"),
                events: (eventsByDate.get(iso) ?? []).map((e) => {
                  const o = resolveOwner(e.ownerType, e.ownerId, members, children);
                  return { id: e.id, title: e.title, time: e.time, ownerColor: o.color, ownerName: o.name };
                }),
                tasks: (tasksByDate.get(iso) ?? []).map(toGridTask),
              };
            })}
            ownerOptions={ownerOptions}
            showDayHeaders
          />
        )}

        {activeView === "day" && (
          <TimeGrid
            days={[
              {
                iso: format(anchorDate, "yyyy-MM-dd"),
                isToday: format(anchorDate, "yyyy-MM-dd") === today,
                weekdayLabel: format(anchorDate, "EEE"),
                dayNumber: format(anchorDate, "d"),
                events: (eventsByDate.get(format(anchorDate, "yyyy-MM-dd")) ?? []).map((e) => {
                  const o = resolveOwner(e.ownerType, e.ownerId, members, children);
                  return { id: e.id, title: e.title, time: e.time, ownerColor: o.color, ownerName: o.name };
                }),
                tasks: (tasksByDate.get(format(anchorDate, "yyyy-MM-dd")) ?? []).map(
                  toGridTask,
                ),
              },
            ]}
            ownerOptions={ownerOptions}
            showDayHeaders={false}
          />
        )}
      </div>

      <div className="flex-[1_1_300px] lg:flex-[1_1_260px] xl:flex-[1_1_300px] min-w-[280px] lg:min-w-[240px] xl:min-w-[280px] flex flex-col gap-6">
        <Card className={panelCardSm}>
          <CardHeader>
            <CardTitle className="font-bold">Add to calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <AddToCalendarForm
              ownerOptions={ownerOptions}
              defaultDate={
                activeView === "month" ? today : format(anchorDate, "yyyy-MM-dd")
              }
            />
          </CardContent>
        </Card>

        <Card className={panelCardSm}>
          <CardHeader>
            <CardTitle className="font-bold">Who&apos;s who</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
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
          </CardContent>
        </Card>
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
  tasksByDate,
  today,
  members,
  kids,
}: {
  monthStart: Date;
  monthEnd: Date;
  eventsByDate: Map<string, EventRow[]>;
  tasksByDate: Map<string, TaskOccurrence[]>;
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
    <div className="fh-card p-2 sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-2">
        {weekdayLabels.map(([short, full]) => (
          <div key={full} className="text-center text-[11px] sm:text-xs font-bold text-muted-foreground">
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
          const dayTasks = tasksByDate.get(iso) ?? [];
          const isToday = iso === today;
          return (
            <Link
              key={iso}
              href={`/calendar?view=day&date=${iso}`}
              className={cn(
                "rounded-xl min-h-[52px] sm:min-h-[96px] p-1 sm:p-2 border flex flex-col gap-0.5 sm:gap-1 transition hover:bg-muted/50",
                isToday ? "border-primary border-2" : "border-border",
              )}
            >
              <div className={cn("text-[11px] sm:text-xs font-bold", isToday && "text-primary")}>
                {format(d, "d")}
              </div>

              {/* Mobile: compact colored dots instead of text (cells are too narrow for labels).
                  Tasks get a hollow dot so they read differently from events. */}
              {dayEvents.length + dayTasks.length > 0 && (
                <div className="flex sm:hidden flex-wrap gap-0.5 mt-auto">
                  {dayEvents.slice(0, 4).map((e) => {
                    const owner = resolveOwner(e.ownerType, e.ownerId, members, kids);
                    return <span key={e.id} className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: owner.color }} />;
                  })}
                  {dayTasks.slice(0, 4).map((t) => {
                    const owner = resolveOwner(t.ownerType, t.ownerId, members, kids);
                    return (
                      <span
                        key={t.key}
                        className="w-1.5 h-1.5 rounded-full shrink-0 border"
                        style={{
                          borderColor: owner.color,
                          background: t.done ? owner.color : "transparent",
                        }}
                      />
                    );
                  })}
                  {dayEvents.length + dayTasks.length > 8 && (
                    <span className="text-[8px] leading-none text-muted-foreground font-bold">
                      +{dayEvents.length + dayTasks.length - 8}
                    </span>
                  )}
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
                {/* Tasks read as outlined chips with a tick box, so a glance
                    tells you what is an appointment and what is work to do.
                    Ticking happens in the day or week view, since the whole
                    cell is a link to that day. */}
                {dayTasks.slice(0, 2).map((t) => {
                  const owner = resolveOwner(t.ownerType, t.ownerId, members, kids);
                  return (
                    <div
                      key={t.key}
                      className="flex items-center gap-1 rounded-md border border-dashed px-1.5 py-0.5"
                      style={{ borderColor: owner.color, color: owner.color }}
                      title={`${t.label} · ${owner.name}`}
                    >
                      <span
                        className="flex size-2.5 shrink-0 items-center justify-center rounded-[3px] border"
                        style={{
                          borderColor: owner.color,
                          background: t.done ? owner.color : "transparent",
                        }}
                      >
                        {t.done ? <Check className="size-2 text-white" strokeWidth={4} /> : null}
                      </span>
                      <span
                        className={`truncate text-[10.5px] font-semibold ${t.done ? "line-through opacity-60" : ""}`}
                      >
                        {t.label}
                      </span>
                      {t.freq ? <Repeat className="size-2.5 shrink-0 opacity-70" /> : null}
                    </div>
                  );
                })}

                {dayEvents.length + dayTasks.length > 5 && (
                  <div className="text-[10px] text-muted-foreground font-semibold px-1.5">
                    +{dayEvents.length + dayTasks.length - 5} more
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
