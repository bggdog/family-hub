"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type NavMember = { id: string; name: string; color: string };

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/calendar", label: "Calendar" },
  { href: "/kids", label: "Kids" },
  { href: "/todos", label: "To-Dos" },
  { href: "/budget", label: "Budget" },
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
    <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 px-4 sm:px-10 py-4 sm:py-5 border-b border-border bg-card">
      <Link href="/today" className="flex items-center gap-3 shrink-0">
        <Image
          src="/icons/icon-192.png"
          alt="Family Hub"
          width={40}
          height={40}
          className="w-10 h-10 rounded-xl shrink-0"
        />
        <div>
          <div className="font-heading text-[19px] font-bold leading-tight">
            {familyName}
          </div>
          <div className="text-xs text-muted-foreground leading-tight">Family Hub</div>
        </div>
      </Link>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex">
          {members.slice(0, 4).map((m, i) => (
            <div
              key={m.id}
              className="w-9 h-9 rounded-full font-heading font-bold text-[13px] text-white border-2 border-card flex items-center justify-center shrink-0"
              style={{
                background: m.color,
                marginRight: i === members.length - 1 ? 0 : -8,
              }}
              title={m.name}
            >
              {m.name[0]?.toUpperCase()}
            </div>
          ))}
        </div>
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            className="h-9 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Log out
          </Button>
        </form>
      </div>

      <nav className="order-3 w-full sm:order-none sm:w-auto flex gap-1 overflow-x-auto sm:overflow-visible scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
        {LINKS.map((l) => {
          const active = pathname?.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 whitespace-nowrap px-3.5 sm:px-4 py-2.5 rounded-xl font-semibold text-sm transition",
                active
                  ? "bg-ink text-cream"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
