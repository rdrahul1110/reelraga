/** Number and label formatting shared by every screen. */

const trim = (v: number, digits: number) => Number(v.toFixed(digits)).toString();

/** 3,379 · 443K · 1.97M */
export function fmtCount(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n < 10_000) return Math.round(n).toLocaleString("en-US");
  if (n < 999_500) {
    const k = n / 1000;
    return `${k < 100 ? trim(k, 1) : Math.round(k)}K`;
  }
  return `${trim(n / 1_000_000, 2)}M`;
}

/** 131× · 5.5× (one decimal under 10) */
export function fmtReach(x: number | null | undefined): string {
  if (x == null || !Number.isFinite(x)) return "";
  return `${x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-US")}×`;
}

export const BREAKOUT_REACH = 5;
export const isBreakout = (x: number | null | undefined) => x != null && x >= BREAKOUT_REACH;

export const fmtPct = (rate: number) => `${Math.round(rate * 100)}%`;

const LABELS: Record<string, string> = {
  unplugged_acoustic: "Unplugged / Acoustic",
  sufi_ghazal: "Sufi & Ghazal",
};

/** "bedroom_home" → "Bedroom home"; known lane keys get their proper name. */
export function humanise(key: string | null | undefined): string {
  if (!key) return "—";
  const known = LABELS[key];
  if (known) return known;
  const s = key.replace(/_/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function fmtDuration(sec: number | null | undefined): string {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

/** Leading count of an "x of y" proof, e.g. "7 of 10 breakouts" → 7. */
export function proofCount(proof: string): number {
  const m = /^(\d+)\s+of\b/.exec(proof.trim());
  return m?.[1] ? Number(m[1]) : 0;
}

/** Blueprint rows backed by a single Reel ("1 of …") are too thin to show. */
export function strongBasics<T extends { proof: string }>(items: T[]): T[] {
  return items.filter((i) => !/^1\s+of\b/.test(i.proof.trim()));
}

export function topBasics<T extends { proof: string }>(items: T[], n = 3): T[] {
  return [...strongBasics(items)].sort((a, b) => proofCount(b.proof) - proofCount(a.proof)).slice(0, n);
}

/** 54% (a value already on a 0–100 scale, e.g. Instagram's skip rate) */
export const fmtPercent = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "—" : `${Math.round(n)}%`);
