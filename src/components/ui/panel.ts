/**
 * Family Hub's card look on top of the shadcn `Card` primitive: a warm, soft
 * elevation and a wider radius than the default, with the hairline ring
 * replaced by the cream border the rest of the app uses.
 */
export const panelCard =
  "rounded-2xl border border-border ring-0 shadow-[var(--shadow-warm)] [--card-spacing:--spacing(6)]";

/** The same, with the tighter padding used by sidebar cards. */
export const panelCardSm =
  "rounded-2xl border border-border ring-0 shadow-[var(--shadow-warm)] [--card-spacing:--spacing(5)]";
