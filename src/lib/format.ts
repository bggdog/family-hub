import { differenceInCalendarWeeks, differenceInCalendarYears, format, isValid, parseISO } from "date-fns";
import { todayIn } from "@/lib/dates";

export function formatTime(hhmm: string | null | undefined): string {
  if (!hhmm) return "";
  const [hStr, mStr] = hhmm.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr ?? "0", 10);
  if (isNaN(h) || isNaN(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${period}`;
}

export function todayISO(): string {
  return todayIn();
}

export function formatDateLong(iso: string): string {
  const d = parseISO(iso);
  if (!isValid(d)) return iso;
  return format(d, "EEEE, MMMM d");
}

/** "Tue 16 Dec" — compact enough for a list row. */
export function formatDateShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function birthdayInfo(iso: string | null | undefined): { label: string; isFuture: boolean } | null {
  if (!iso) return null;
  const d = parseISO(iso);
  if (!isValid(d)) return null;
  const now = new Date();

  if (d.getTime() > now.getTime()) {
    const weeks = differenceInCalendarWeeks(d, now);
    if (weeks <= 0) return { label: "due any day", isFuture: true };
    return { label: `due in ${weeks} week${weeks === 1 ? "" : "s"}`, isFuture: true };
  }

  const years = differenceInCalendarYears(now, d);
  if (years <= 0) {
    return { label: "born this year", isFuture: false };
  }
  return { label: `${years} year${years === 1 ? "" : "s"} old`, isFuture: false };
}
