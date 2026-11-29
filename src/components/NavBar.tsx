"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/(auth)/actions";

type NavMember = { id: string; name: string; color: string };

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/calendar", label: "Calendar" },
  { href: "/kids", label: "Kids" },
  { href: "/todos", label: "To-Dos" },
  { href: "/family", label: "Family" },
];

export default function NavBar({
  familyName,
  members,
}: {
  familyName: string;
  members: NavMember[];
}) {
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 px-4 sm:px-10 py-4 sm:py-5 border-b border-border bg-[#FFFDF9]">
      <Link href="/today" className="flex items-center gap-3 shrink-0">
        <div className="w-10 h-10 rounded-xl bg-coral flex items-center justify-center shrink-0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 3 L21 9.5 L21 20 L14 20 L14 14 L10 14 L10 20 L3 20 L3 9.5 Z"
              stroke="white"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <div className="font-heading text-[19px] font-bold text-ink leading-tight">{familyName}</div>
          <div className="text-xs text-ink-soft leading-tight">Family Hub</div>
        </div>
      </Link>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex">
          {members.slice(0, 4).map((m, i) => (
            <div
              key={m.id}
              className="w-9 h-9 rounded-full font-heading font-bold text-[13px] text-white border-2 border-white flex items-center justify-center shrink-0"
              style={{ background: m.color, marginRight: i === members.length - 1 ? 0 : -8 }}
              title={m.name}
            >
              {m.name[0]?.toUpperCase()}
            </div>
          ))}
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            className="text-xs font-semibold text-ink-soft hover:text-ink px-3 py-2 rounded-lg hover:bg-[#F4EDE2] transition whitespace-nowrap"
          >
            Log out
          </button>
        </form>
      </div>

      <nav
        className="order-3 w-full sm:order-none sm:w-auto flex gap-1 overflow-x-auto sm:overflow-visible scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {LINKS.map((l) => {
          const active = pathname?.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`shrink-0 whitespace-nowrap px-3.5 sm:px-4 py-2.5 rounded-xl font-semibold text-sm transition ${
                active ? "bg-ink text-cream" : "text-ink-soft hover:bg-[#F4EDE2] hover:text-ink"
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
