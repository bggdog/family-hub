import Link from "next/link";
import { db } from "@/db";
import { events, todos, routineItems } from "@/db/schema";
import { and, eq, asc, desc } from "drizzle-orm";
import type { Owner } from "@/lib/data";
import { requireSession } from "@/lib/auth";
import { getFamilyData, resolveOwner } from "@/lib/data";
import { formatTime, formatDateLong, todayISO, birthdayInfo } from "@/lib/format";
import { createTodoAction, toggleTodoAction } from "../actions";

export default async function TodayPage() {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);
  const me = members.find((m) => m.id === session.memberId);
  const today = todayISO();

  const todaysEvents = await db
    .select()
    .from(events)
    .where(and(eq(events.familyId, session.familyId), eq(events.date, today)))
    .orderBy(asc(events.time));

  const allTodos = await db
    .select()
    .from(todos)
    .where(eq(todos.familyId, session.familyId))
    .orderBy(asc(todos.done), desc(todos.createdAt));

  const allRoutineItems = await db
    .select()
    .from(routineItems)
    .where(eq(routineItems.familyId, session.familyId))
    .orderBy(asc(routineItems.sortOrder));

  const upcoming: { owner: Owner; href: string; item: typeof routineItems.$inferSelect }[] = [];
  const seenOwners = new Set<string>();
  for (const item of allRoutineItems) {
    const key = `${item.ownerType}:${item.ownerId}`;
    if (seenOwners.has(key)) continue;
    seenOwners.add(key);
    const owner = resolveOwner(item.ownerType, item.ownerId, members, children);
    if (owner.type === "family" || !owner.id) continue;
    const href = owner.type === "member" ? `/family/${owner.id}` : `/kids/${owner.id}`;
    upcoming.push({ owner, href, item });
  }

  const dueSoon = children
    .map((c) => ({ child: c, info: birthdayInfo(c.birthday) }))
    .find((x) => x.info?.isFuture);

  const greetingName = me?.name?.split(" ")[0] ?? "there";

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-wrap gap-7">
      {/* Left column */}
      <div className="flex-[999_1_640px] lg:flex-[999_1_420px] xl:flex-[999_1_640px] min-w-0 flex flex-col gap-6">
        <div>
          <h1 className="font-heading text-[28px] sm:text-[30px] font-bold text-ink">
            Good day, {greetingName} 👋
          </h1>
          <p className="text-[15px] text-ink-soft mt-1">
            {formatDateLong(today)} · {todaysEvents.length} event{todaysEvents.length === 1 ? "" : "s"}, {allTodos.filter((t) => !t.done).length} to-dos open
          </p>
        </div>

        <div className="bg-surface border border-border rounded-[20px] shadow-sm p-7">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="font-heading text-lg font-bold">Today&apos;s schedule</h2>
            <div className="flex gap-3 text-xs text-ink-soft flex-wrap">
              {children.map((c) => (
                <span key={c.id} className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </span>
              ))}
            </div>
          </div>

          {todaysEvents.length === 0 ? (
            <p className="text-sm text-ink-soft py-6 text-center">
              Nothing on the calendar for today yet.
            </p>
          ) : (
            <div className="flex flex-col">
              {todaysEvents.map((e) => {
                const owner = resolveOwner(e.ownerType, e.ownerId, members, children);
                return (
                  <div key={e.id} className="flex gap-4 py-3.5 border-t border-[#F3ECE1] first:border-t-0">
                    <div className="w-16 shrink-0 text-[13px] text-ink-soft font-semibold pt-0.5">
                      {formatTime(e.time) || "All day"}
                    </div>
                    <div className="w-1 rounded-full shrink-0" style={{ background: owner.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[15px] font-semibold">{e.title}</div>
                      <div className="text-[13px] text-ink-soft mt-0.5">{owner.name}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {upcoming.length > 0 && (
          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-7">
            <h2 className="font-heading text-lg font-bold mb-4">Family routines</h2>
            <div className="flex flex-col gap-3.5">
              {upcoming.map((u) => (
                <Link key={u.item.id} href={u.href} className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-full font-heading font-bold text-sm text-white flex items-center justify-center shrink-0"
                    style={{ background: u.owner.color }}
                  >
                    {u.owner.initial}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold">
                      {u.owner.name} · {formatTime(u.item.time)} {u.item.title}
                    </div>
                    {u.item.note && <div className="text-xs text-ink-soft">{u.item.note}</div>}
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M9 6l6 6-6 6" stroke="#8A7F72" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right column */}
      <div className="flex-[1_1_320px] lg:flex-[1_1_260px] xl:flex-[1_1_320px] min-w-[280px] lg:min-w-[240px] xl:min-w-[280px] flex flex-col gap-6">
        {dueSoon && (
          <div className="rounded-[20px] p-6 bg-ink">
            <div className="flex items-center gap-2.5 mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 21s-7.5-4.6-10-9.3C.6 8.3 2.4 4.8 6 4.2c2.2-.4 4 .8 6 3 2-2.2 3.8-3.4 6-3 3.6.6 5.4 4.1 4 7.5C19.5 16.4 12 21 12 21Z" fill="#F2785C" />
              </svg>
              <span className="text-[#F2E8DC] font-semibold text-sm">{dueSoon.child.name}</span>
            </div>
            <div className="font-heading text-white text-[32px] font-bold leading-tight">
              {dueSoon.info?.label}
            </div>
          </div>
        )}

        <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-heading text-base font-bold">Quick to-do</h2>
          </div>
          <form action={createTodoAction} className="flex flex-col gap-2 mb-3">
            <div className="flex gap-2">
              <input
                name="label"
                placeholder="Add a to-do..."
                className="flex-1 min-w-0 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral"
              />
              <button className="w-9 h-9 shrink-0 rounded-full bg-coral text-white text-lg font-bold">+</button>
            </div>
            <select
              name="owner"
              defaultValue="family"
              className="text-xs rounded-lg border border-border px-2.5 py-1.5 outline-none focus:border-coral bg-white text-ink-soft"
            >
              <option value="family">Assign to: Whole family</option>
              {members.map((m) => (
                <option key={m.id} value={`member:${m.id}`}>Assign to: {m.name}</option>
              ))}
              {children.map((c) => (
                <option key={c.id} value={`child:${c.id}`}>Assign to: {c.name}</option>
              ))}
            </select>
          </form>
          <div className="flex flex-col gap-0.5 max-h-[340px] overflow-y-auto">
            {allTodos.length === 0 && <p className="text-sm text-ink-soft py-4 text-center">All clear. 🎉</p>}
            {allTodos.slice(0, 8).map((t) => {
              const owner = resolveOwner(t.ownerType, t.ownerId, members, children);
              return (
                <form key={t.id} action={toggleTodoAction} className="flex items-center gap-3 py-2 px-1.5 rounded-lg">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="done" value={String(t.done)} />
                  <button type="submit" className="shrink-0" aria-label="Toggle done">
                    <span
                      className={`w-[18px] h-[18px] rounded-md border-2 flex items-center justify-center ${
                        t.done ? "bg-coral border-coral" : "border-border"
                      }`}
                    >
                      {t.done && (
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                          <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                  </button>
                  <span className={`text-sm flex-1 ${t.done ? "line-through text-ink-soft" : ""}`}>{t.label}</span>
                  <span
                    className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0"
                    style={{ background: owner.color + "22", color: owner.color }}
                  >
                    {owner.name}
                  </span>
                </form>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
