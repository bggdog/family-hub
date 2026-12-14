"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Check, LogOut } from "lucide-react";
import { logoutAction, switchMemberAction } from "@/app/(auth)/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  currentMemberId,
}: {
  familyName: string;
  members: NavMember[];
  currentMemberId: string;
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

      <nav className="order-3 w-full sm:order-none sm:w-auto sm:ml-auto flex gap-1 overflow-x-auto sm:overflow-visible scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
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

      <AccountMenu
        familyName={familyName}
        members={members}
        currentMemberId={currentMemberId}
      />
    </div>
  );
}

/**
 * The avatar stack doubles as the account menu.
 *
 * It opens on hover for a mouse and on tap for a phone, where there is no
 * hover at all — losing the only way to sign out on a touch screen would be a
 * poor trade for a tidier bar. Closing is delayed slightly so the pointer can
 * cross the gap into the menu without it vanishing.
 */
function AccountMenu({
  familyName,
  members,
  currentMemberId,
}: {
  familyName: string;
  members: NavMember[];
  currentMemberId: string;
}) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <div
        className="shrink-0"
        onMouseEnter={() => {
          cancelClose();
          setOpen(true);
        }}
        onMouseLeave={scheduleClose}
      >
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Account menu"
            className="flex items-center rounded-full p-0.5 outline-none transition hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            {members.slice(0, 4).map((m, i) => {
              const isCurrent = m.id === currentMemberId;
              return (
                <span
                  key={m.id}
                  className={cn(
                    "w-9 h-9 rounded-full font-heading font-bold text-[13px] text-white border-2 flex items-center justify-center shrink-0 transition",
                    // Whoever is signed in sits in front and keeps full colour.
                    isCurrent
                      ? "border-card ring-2 ring-foreground/70"
                      : "border-card opacity-45",
                  )}
                  style={{
                    background: m.color,
                    marginRight: i === Math.min(members.length, 4) - 1 ? 0 : -8,
                    zIndex: isCurrent ? 1 : 0,
                  }}
                  title={isCurrent ? `${m.name} (signed in)` : m.name}
                >
                  {m.name[0]?.toUpperCase()}
                </span>
              );
            })}
          </button>
        </DropdownMenuTrigger>
      </div>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-48"
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
          Switch member ·{" "}
          <span className="font-semibold text-foreground">{familyName}</span>
        </DropdownMenuLabel>

        {members.map((m) => {
          const isCurrent = m.id === currentMemberId;
          return (
            <form key={m.id} action={switchMemberAction}>
              <input type="hidden" name="memberId" value={m.id} />
              <DropdownMenuItem asChild disabled={isCurrent}>
                <button
                  type="submit"
                  className="w-full cursor-pointer"
                  aria-current={isCurrent ? "true" : undefined}
                >
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                    style={{ background: m.color }}
                  >
                    {m.name[0]?.toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{m.name}</span>
                  {isCurrent ? (
                    <Check className="size-3.5 shrink-0 text-muted-foreground" />
                  ) : null}
                </button>
              </DropdownMenuItem>
            </form>
          );
        })}

        <DropdownMenuSeparator />
        <form action={logoutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full cursor-pointer">
              <LogOut className="size-4" />
              Log out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
