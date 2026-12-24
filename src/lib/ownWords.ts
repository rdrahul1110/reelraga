/**
 * Keeps another creator's sentence out of "your version". If a tip repeats five words in a row that the creator said or
 * wrote, the quoted bit becomes "your own line"; if the copy isn't inside quotes, the whole tip is dropped.
 */
const words = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{M}\p{N}']+/gu)?.map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean) ?? [];
/** Five in a row counts as a copy. Inside quotes four is enough: a quoted example that keeps "I know how to" is just their line with one word changed. */
const RUN = 5;
const QUOTED_RUN = 4;

export function repeats(text: string, theirs: string[], run = RUN): boolean {
  const mine = words(text);
  if (mine.length < run) return false;
  const known = new Set<string>();
  for (const t of theirs) {
    const w = words(t);
    for (let i = 0; i + run <= w.length; i++) known.add(w.slice(i, i + run).join(" "));
  }
  for (let i = 0; i + run <= mine.length; i++) if (known.has(mine.slice(i, i + run).join(" "))) return true;
  return false;
}

// An opening quote follows a space, a colon or a bracket; a closing one is followed by punctuation, a space or the end. So the ' in "don't" is safe.
const QUOTED = /(^|[\s(:])["“'‘](.+?)["”'’](?=[\s.,;!?)]|$)/g;

export function ownWords(text: string, theirs: string[]): string | null {
  const swapped = text.replace(QUOTED, (all, before: string, inside: string) => (repeats(inside, theirs, QUOTED_RUN) ? `${before}your own line` : all));
  return repeats(swapped, theirs) ? null : swapped;
}
