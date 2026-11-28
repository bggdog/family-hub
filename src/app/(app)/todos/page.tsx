import { db } from "@/db";
import { todos } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { createTodoAction, toggleTodoAction, deleteTodoAction } from "../actions";

export default async function TodosPage() {
  const session = await requireSession();
  const { members, children } = await getFamilyData(session.familyId);

  const allTodos = await db
    .select()
    .from(todos)
    .where(eq(todos.familyId, session.familyId))
    .orderBy(asc(todos.done));

  type Group = { key: string; owner: string; label: string; color: string; initial: string; items: typeof allTodos };

  const groups: Group[] = [
    { key: "family", owner: "family", label: "Household", color: "#6D93B8", initial: "🏡", items: [] },
    ...members.map((m) => ({ key: `member:${m.id}`, owner: `member:${m.id}`, label: `${m.name}'s list`, color: m.color, initial: m.name[0]?.toUpperCase() ?? "?", items: [] as typeof allTodos })),
    ...children.map((c) => ({ key: `child:${c.id}`, owner: `child:${c.id}`, label: `${c.name}'s list`, color: c.color, initial: c.name[0]?.toUpperCase() ?? "?", items: [] as typeof allTodos })),
  ];

  for (const t of allTodos) {
    const key = t.ownerType === "family" ? "family" : `${t.ownerType}:${t.ownerId}`;
    const group = groups.find((g) => g.key === key);
    if (group) group.items.push(t);
  }

  return (
    <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-9 pb-16">
      <h1 className="font-heading text-[28px] font-bold mb-1">To-do lists</h1>
      <p className="text-sm text-ink-soft mb-7">
        Every list, by who it&apos;s for — add something to the household list or straight to a family member or kid.
      </p>

      <div className="flex flex-wrap gap-6">
        {groups.map((g) => (
          <div key={g.key} className="bg-surface border border-border rounded-[20px] shadow-sm p-6 flex-[1_1_280px] min-w-[260px]">
            <div className="flex items-center gap-2.5 mb-4">
              <div
                className="w-[30px] h-[30px] rounded-full font-heading font-bold text-xs text-white flex items-center justify-center shrink-0"
                style={{ background: g.color }}
              >
                {g.initial}
              </div>
              <div className="font-heading text-base font-bold flex-1">{g.label}</div>
              <div className="text-xs text-ink-soft font-semibold">
                {g.items.filter((t) => t.done).length}/{g.items.length}
              </div>
            </div>

            <div className="flex flex-col gap-0.5 mb-3">
              {g.items.length === 0 && <p className="text-[13px] text-ink-soft py-2">Nothing here yet.</p>}
              {g.items.map((t) => (
                <div key={t.id} className="flex items-center gap-2.5 py-1.5 group">
                  <form action={toggleTodoAction} className="flex items-center gap-2.5 flex-1 min-w-0">
                    <input type="hidden" name="id" value={t.id} />
                    <input type="hidden" name="done" value={String(t.done)} />
                    <button type="submit" className="shrink-0" aria-label="Toggle done">
                      <span
                        className="w-4 h-4 rounded-md border-2 flex items-center justify-center"
                        style={t.done ? { background: g.color, borderColor: g.color } : { borderColor: "#EFE7DA" }}
                      >
                        {t.done && (
                          <svg width="9" height="9" viewBox="0 0 24 24" fill="none">
                            <path d="M5 13l4 4L19 7" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                    </button>
                    <span className={`text-[13.5px] flex-1 truncate ${t.done ? "line-through text-ink-soft" : ""}`}>
                      {t.label}
                    </span>
                  </form>
                  <form action={deleteTodoAction}>
                    <input type="hidden" name="id" value={t.id} />
                    <button className="opacity-0 group-hover:opacity-100 text-ink-soft hover:text-coral text-xs px-1" aria-label="Delete">✕</button>
                  </form>
                </div>
              ))}
            </div>

            <form action={createTodoAction} className="flex gap-2 pt-2 border-t border-[#F3ECE1]">
              <input type="hidden" name="owner" value={g.owner} />
              <input
                name="label"
                placeholder="+ Add item"
                className="flex-1 min-w-0 text-[13px] rounded-lg border border-border px-3 py-2 outline-none focus:border-coral"
              />
              <button className="px-3 rounded-lg text-white text-xs font-bold" style={{ background: g.color }}>Add</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
