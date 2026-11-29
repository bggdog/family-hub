import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { getFamilyData } from "@/lib/data";
import { birthdayInfo } from "@/lib/format";
import { createChildAction } from "../actions";

const COLOR_OPTIONS = ["#E39AA8", "#E8B454", "#7CA185", "#6D93B8", "#B98FD1", "#F2785C"];

export default async function FamilyPage() {
  const session = await requireSession();
  const { family, members, children } = await getFamilyData(session.familyId);

  return (
    <div className="w-full max-w-[1100px] mx-auto px-6 sm:px-10 py-9 pb-16 flex flex-col gap-7">
      <div>
        <h1 className="font-heading text-[28px] font-bold">Family setup</h1>
        <p className="text-sm text-ink-soft mt-1">
          Add the people and little ones in your household, and invite co-parents or caregivers to see the shared calendar.
        </p>
      </div>

      <div className="flex flex-wrap gap-7">
        <div className="flex-[1_1_400px] min-w-[300px] flex flex-col gap-5">
          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-[17px] font-bold mb-1">Invite a caregiver</h2>
            <p className="text-xs text-ink-soft mb-4">
              Share this code — they enter it when they sign up and land right in your family.
            </p>
            <div className="flex items-center justify-between bg-[#FCF2DC] rounded-xl px-4 py-3">
              <span className="font-heading font-bold text-lg tracking-wide text-[#9C7418]">{family?.inviteCode}</span>
            </div>
          </div>

          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-[17px] font-bold mb-1">Grown-ups</h2>
            <p className="text-xs text-ink-soft mb-4">Tap someone to set up their routine or to-do list.</p>
            <div className="flex flex-col gap-1">
              {members.map((m) => (
                <Link
                  key={m.id}
                  href={`/family/${m.id}`}
                  className="flex items-center gap-3.5 -mx-2 px-2 py-1.5 rounded-xl hover:bg-[#F8F2E8] transition"
                >
                  <div
                    className="w-11 h-11 rounded-full font-heading font-bold text-base text-white flex items-center justify-center shrink-0"
                    style={{ background: m.color }}
                  >
                    {m.name[0]?.toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="text-[14.5px] font-semibold">{m.name}</div>
                    <div className="text-[12.5px] text-ink-soft">{m.role}</div>
                  </div>
                  {m.id === session.memberId && (
                    <span className="text-[11px] font-bold text-[#45704B] bg-[#EAF3EB] px-2.5 py-1 rounded-full">You</span>
                  )}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                    <path d="M9 6l6 6-6 6" stroke="#C9BEAF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-[17px] font-bold mb-1">Kids</h2>
            <p className="text-xs text-ink-soft mb-4">Tap a kid to set up their routine or to-do list.</p>
            {children.length === 0 && <p className="text-sm text-ink-soft mb-2">No children added yet.</p>}
            <div className="flex flex-col gap-1">
              {children.map((c) => {
                const info = birthdayInfo(c.birthday);
                return (
                  <Link
                    key={c.id}
                    href={`/kids/${c.id}`}
                    className="flex items-center gap-3.5 -mx-2 px-2 py-1.5 rounded-xl hover:bg-[#F8F2E8] transition"
                  >
                    <div
                      className="w-11 h-11 rounded-full font-heading font-bold text-base text-white flex items-center justify-center shrink-0"
                      style={{ background: c.color }}
                    >
                      {c.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="text-[14.5px] font-semibold">{c.name}</div>
                      <div className="text-[12.5px] text-ink-soft">{info?.label ?? "No birthday set"}</div>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
                      <path d="M9 6l6 6-6 6" stroke="#C9BEAF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex-[1_1_340px] min-w-[300px]">
          <div className="bg-surface border border-border rounded-[20px] shadow-sm p-6">
            <h2 className="font-heading text-[17px] font-bold mb-1">New child profile</h2>
            <p className="text-xs text-ink-soft mb-4">
              They&apos;ll get their own routine, to-do list, and color tag across the whole app.
            </p>

            <form action={createChildAction} className="flex flex-col gap-3.5">
              <div>
                <div className="text-xs font-semibold mb-1.5">Name</div>
                <input name="name" required placeholder="e.g. Melania" className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral" />
              </div>
              <div>
                <div className="text-xs font-semibold mb-1.5">Birthday or due date</div>
                <input name="birthday" type="date" className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral" />
              </div>
              <div>
                <div className="text-xs font-semibold mb-2">Color tag</div>
                <div className="flex gap-2.5 flex-wrap">
                  {COLOR_OPTIONS.map((hex, i) => (
                    <label key={hex}>
                      <input type="radio" name="color" value={hex} defaultChecked={i === 0} className="peer sr-only" />
                      <span
                        className="block w-8 h-8 rounded-full cursor-pointer ring-offset-2 peer-checked:ring-2 ring-ink"
                        style={{ background: hex }}
                      />
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold mb-1.5">Notes (allergies, routines, etc.)</div>
                <textarea
                  name="notes"
                  rows={3}
                  placeholder="e.g. peanut allergy, sleeps with &quot;Biscuit&quot; the bunny..."
                  className="w-full text-sm rounded-xl border border-border px-3.5 py-3 outline-none focus:border-coral resize-y"
                />
              </div>
              <button className="rounded-xl bg-coral text-white font-bold text-sm py-3 mt-1">Create profile</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
