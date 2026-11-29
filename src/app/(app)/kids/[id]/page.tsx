import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { routineItems, todos } from "@/db/schema";
import { and, asc, eq } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { formatTime, birthdayInfo } from "@/lib/format";
import { createRoutineItemAction, deleteRoutineItemAction, createTodoAction, toggleTodoAction } from "../../actions";

export default async function ChildPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireSession();
  const { id } = await params;
  const { members, children: allChildren } = await getFamilyData(session.familyId);

  const child = allChildren.find((c) => c.id === id);
  if (!child) notFound();

  const routine = await db
    .select()
    .from(routineItems)
    .where(and(eq(routineItems.ownerType, "child"), eq(routineItems.ownerId, id)))
    .orderBy(asc(routineItems.sortOrder));

  const childTodos = await db
    .select()
    .from(todos)
    .where(and(eq(todos.familyId, session.familyId), eq(todos.ownerType, "child"), eq(todos.ownerId, id)))
    .orderBy(asc(todos.done));

  const info = birthdayInfo(child.birthday);

  const ownerOptions = [
    ...allChildren.map((c) => ({ value: `child:${c.id}`, label: c.name })),
    ...members.map((m) => ({ value: `member:${m.id}`, label: m.name })),
  ];

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16">
      <div className="flex gap-2.5 mb-6 flex-wrap">
        {allChildren.map((c) => (
          <Link
            key={c.id}
            href={`/kids/${c.id}`}
            className={`px-4 py-2 rounded-full font-bold text-[13px] border-2 ${
              c.id === child.id ? "text-white border-transparent" : "bg-white border-border text-ink"
            }`}
            style={c.id === child.id ? { background: c.color } : undefined}
          >
            {c.name}
          </Link>
        ))}
        <Link
          href="/family"
          className="px-4 py-2 rounded-full font-bold text-[13px] border-2 border-border bg-white text-ink-soft"
        >
          + Add a child
        </Link>
      </div>

      <div className="flex flex-wrap gap-7">
        <div className="flex-[999_1_640px] lg:flex-[999_1_420px] xl:flex-[999_1_640px] min-w-0 flex flex-col gap-6">
          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-7 flex items-center gap-5 flex-wrap">
            <div
              className="w-[72px] h-[72px] rounded-full font-heading font-bold text-[26px] text-white flex items-center justify-center shrink-0"
              style={{ background: child.color }}
            >
              {child.name[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-[200px]">
              <div className="font-heading text-2xl font-bold">{child.name}</div>
              <div className="text-[13px] text-ink-soft mt-0.5">
                {info?.label ?? "No birthday set"}
              </div>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-7">
            <h2 className="font-heading text-lg font-bold mb-4">Daily routine</h2>
            {routine.length === 0 && (
              <p className="text-sm text-ink-soft mb-4">No routine steps yet — add the first one below.</p>
            )}
            <div className="flex flex-col mb-5">
              {routine.map((r) => (
                <div key={r.id} className="flex gap-4 py-3 border-t border-[#F3ECE1] first:border-t-0 items-start">
                  <div className="w-14 shrink-0 text-[13px] text-ink-soft font-semibold">{formatTime(r.time)}</div>
                  <div className="w-9 h-9 rounded-lg bg-[#FCF2DC] flex items-center justify-center text-base shrink-0">
                    {r.icon}
                  </div>
                  <div className="flex-1">
                    <div className="text-[14.5px] font-semibold">{r.title}</div>
                    {r.note && <div className="text-xs text-ink-soft mt-0.5">{r.note}</div>}
                  </div>
                  <form action={deleteRoutineItemAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <button className="text-ink-soft hover:text-coral text-xs font-semibold px-2 py-1" aria-label="Remove step">✕</button>
                  </form>
                </div>
              ))}
            </div>

            <form action={createRoutineItemAction} className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-[#F3ECE1]">
              <select
                name="owner"
                defaultValue={`child:${child.id}`}
                className="col-span-2 sm:col-span-4 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral bg-white"
              >
                {ownerOptions.map((o) => (
                  <option key={o.value} value={o.value}>Assign to: {o.label}</option>
                ))}
              </select>
              <input name="time" type="time" required className="col-span-1 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral" />
              <input name="icon" placeholder="🛁" maxLength={2} className="col-span-1 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral text-center" />
              <input name="title" placeholder="Step (e.g. Bath time)" required className="col-span-2 sm:col-span-1 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral" />
              <input name="note" placeholder="Note (optional)" className="col-span-2 sm:col-span-1 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral" />
              <button className="col-span-2 sm:col-span-4 rounded-lg bg-[#FCF2DC] text-[#9C7418] font-bold text-sm py-2.5 mt-1">
                + Add routine step
              </button>
            </form>
          </div>
        </div>

        <div className="flex-[1_1_300px] lg:flex-[1_1_260px] xl:flex-[1_1_300px] min-w-[280px] lg:min-w-[240px] xl:min-w-[280px] flex flex-col gap-6">
          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-base font-bold mb-3.5">{child.name}&apos;s to-do list</h2>
            <form action={createTodoAction} className="flex flex-col gap-2 mb-3">
              <div className="flex gap-2">
                <input
                  name="label"
                  placeholder="Add a to-do..."
                  className="flex-1 min-w-0 text-sm rounded-lg border border-border px-3 py-2 outline-none focus:border-coral"
                />
                <button className="w-9 h-9 shrink-0 rounded-full text-white text-lg font-bold" style={{ background: child.color }}>+</button>
              </div>
              <select
                name="owner"
                defaultValue={`child:${child.id}`}
                className="text-xs rounded-lg border border-border px-2.5 py-1.5 outline-none focus:border-coral bg-white text-ink-soft"
              >
                {ownerOptions.map((o) => (
                  <option key={o.value} value={o.value}>Assign to: {o.label}</option>
                ))}
              </select>
            </form>
            <div className="flex flex-col gap-0.5">
              {childTodos.length === 0 && <p className="text-sm text-ink-soft py-3 text-center">Nothing on the list.</p>}
              {childTodos.map((t) => (
                <form key={t.id} action={toggleTodoAction} className="flex items-center gap-3 py-2 px-1">
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="done" value={String(t.done)} />
                  <button type="submit" className="shrink-0" aria-label="Toggle done">
                    <span
                      className={`w-[17px] h-[17px] rounded-md border-2 flex items-center justify-center`}
                      style={t.done ? { background: child.color, borderColor: child.color } : { borderColor: "#EFE7DA" }}
                    >
                      {t.done && (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none">
                          <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                  </button>
                  <span className={`text-[13.5px] flex-1 ${t.done ? "line-through text-ink-soft" : ""}`}>{t.label}</span>
                </form>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-base font-bold mb-2.5">Good to know</h2>
            <p className="text-[13.5px] text-[#544B41] whitespace-pre-line">
              {child.notes || "Nothing noted yet — add allergies, favorite comfort items, or anything else in Family settings."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
