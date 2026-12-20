/** Static delay classes from `globals.css` — kept literal so Tailwind can see them. */
export const FADE_DELAY_CLASSES = [
  "animate-delay-1",
  "animate-delay-2",
  "animate-delay-3",
  "animate-delay-4",
  "animate-delay-5",
] as const;

/** Returns a literal `animate-delay-*` class for the 0-based item index (capped at 5). */
export function fadeDelayClass(index: number): string {
  const safeIndex = Math.min(Math.max(Math.trunc(index), 0), FADE_DELAY_CLASSES.length - 1);
  return FADE_DELAY_CLASSES[safeIndex];
}
