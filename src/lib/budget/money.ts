export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${(abs / 100).toFixed(2)}`;
}

/** Parse a dollar string like "12.50" or "12" into cents. Returns null if invalid. */
export function parseDollarsToCents(raw: string): number | null {
  const trimmed = raw.trim().replace(/^\$/, "");
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [dollars, fraction = ""] = trimmed.split(".");
  const cents =
    Number.parseInt(dollars, 10) * 100 +
    Number.parseInt(fraction.padEnd(2, "0"), 10);
  if (!Number.isFinite(cents) || cents <= 0 || cents > 999_999) return null;
  return cents;
}
