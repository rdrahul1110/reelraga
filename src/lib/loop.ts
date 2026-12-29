import { reportLines, type CardReel, type CardUsual, type CardLine } from "./reportCard";

/**
 * The post -> improve -> post loop. Pure rules over the creator's own Reels (oldest first):
 *  - "your focus": the one number to work on, carried into the next shot plan,
 *  - focus met / habit formed,
 *  - progress over the last Reels, and a small win for a Reel.
 * No stored state: everything is worked out again from the Reels, so it can't drift.
 */

export type Metric = "hook" | "watch" | "spread";

export interface SeriesReel extends CardReel {
  posted_at: string | null;
}

export const FOCUS_TEXT: Record<Metric, { title: string; how: string }> = {
  hook: {
    title: "Open stronger",
    how: "Start on your strongest moment (the chorus or the riff), not the intro, so more people stay past 3 seconds.",
  },
  watch: {
    title: "Keep them watching",
    how: "Keep only the best part of the song and cut slow bits, so people stay to the end.",
  },
  spread: {
    title: "Get shares and saves",
    how: "End with a reason to share or save: \"Send this to someone who loves this song\".",
  },
};

const METRIC_LABEL: Record<Metric, string> = { hook: "hook", watch: "watch time", spread: "shares & saves" };

/** Value of a metric for one Reel (higher is better for all three). */
export function metricValue(r: CardReel, m: Metric): number | null {
  if (m === "hook") return r.stay_pct;
  if (m === "watch") return r.avg_watch_ms;
  return r.spread_per_1k;
}

const usualOf = (u: CardUsual | null, m: Metric) => (u == null ? null : m === "hook" ? u.stay_pct : m === "watch" ? u.avg_watch_ms : u.spread_per_1k);

/** The weakest of the three against the creator's usual (lowest ratio), skipping habits already formed. */
export function weakestMetric(r: CardReel, u: CardUsual | null, skip: Metric[] = []): Metric | null {
  let best: { m: Metric; ratio: number } | null = null;
  for (const m of ["hook", "watch", "spread"] as Metric[]) {
    if (skip.includes(m)) continue;
    const v = metricValue(r, m);
    const base = usualOf(u, m);
    if (v == null || base == null || base <= 0) continue;
    const ratio = v / base;
    if (!best || ratio < best.ratio) best = { m, ratio };
  }
  return best?.m ?? null;
}

const markOf = (lines: CardLine[], m: Metric) => lines.find((l) => l.id === m)?.mark ?? "none";

export interface FocusState {
  focus: Metric | null;
  /** Reels in a row that met the current focus (0, 1). Two in a row turns it into a habit. */
  streak: number;
  habits: Metric[];
  /** For the most recent judged Reel: did it meet the focus it was given? null = no focus yet. */
  lastMet: boolean | null;
  /** The focus the most recent judged Reel was measured against. */
  lastFocus: Metric | null;
}

/** Walks the creator's judged Reels in order and works out the current focus. */
export function focusState(series: SeriesReel[], u: CardUsual | null): FocusState {
  const judged = series.filter((r) => !r.too_early).sort((a, b) => (a.posted_at ?? "").localeCompare(b.posted_at ?? ""));
  let focus: Metric | null = null;
  let streak = 0;
  const habits: Metric[] = [];
  let lastMet: boolean | null = null;
  let lastFocus: Metric | null = null;
  for (const r of judged) {
    const lines = reportLines(r, u);
    if (focus) {
      lastFocus = focus;
      const mark = markOf(lines, focus);
      if (mark === "none") continue;
      const met = mark !== "low";
      lastMet = met;
      streak = met ? streak + 1 : 0;
      if (streak >= 2) {
        habits.push(focus);
        focus = weakestMetric(r, u, habits);
        streak = 0;
      }
    } else {
      focus = weakestMetric(r, u, habits);
      lastFocus = null;
      lastMet = null;
    }
  }
  return { focus, streak, habits, lastMet, lastFocus };
}

/** "Hook: 4 → 5 in 10 stayed" — average of the first 3 vs the last 3 judged Reels. Null with fewer than 4. */
export function progressLine(series: SeriesReel[], m: Metric): { text: string; up: boolean | null; values: number[] } | null {
  const vals = series
    .filter((r) => !r.too_early)
    .sort((a, b) => (a.posted_at ?? "").localeCompare(b.posted_at ?? ""))
    .map((r) => metricValue(r, m))
    .filter((v): v is number => v != null);
  if (vals.length < 4) return null;
  const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
  const from = avg(vals.slice(0, 3));
  const to = avg(vals.slice(-3));
  const show = (v: number) =>
    m === "hook" ? `${Math.round(v / 10)} in 10` : m === "watch" ? `${(v / 1000).toFixed(1)}s` : `${Math.round(v * 10) / 10}`;
  const unit = m === "hook" ? " stayed" : m === "spread" ? " per 1,000 views" : "";
  const label = m === "hook" ? "Hook" : m === "watch" ? "Watch time" : "Shares & saves";
  const change = (to - from) / (from || 1);
  const up = Math.abs(change) < 0.05 ? null : change > 0;
  return { text: `${label}: ${show(from)} → ${show(to)}${unit}`, up, values: vals };
}

/** A small win worth saying out loud: the Reel's best number vs the last 5 judged Reels. */
export function smallWin(r: SeriesReel, series: SeriesReel[]): string | null {
  const prev = series.filter((x) => !x.too_early && x.ig_media_id !== r.ig_media_id && (x.posted_at ?? "") < (r.posted_at ?? "")).slice(-5);
  if (prev.length < 3) return null;
  for (const m of ["hook", "spread", "watch"] as Metric[]) {
    const v = metricValue(r, m);
    const others = prev.map((x) => metricValue(x, m)).filter((x): x is number => x != null);
    if (v != null && others.length >= 3 && v > Math.max(...others)) return `Your best ${METRIC_LABEL[m]} in your last ${others.length + 1} Reels`;
  }
  return null;
}

/** "Focus met: 5 in 10 stayed past 3 seconds" / "Focus not met yet" for a verdict card. */
export function focusVerdict(r: CardReel, u: CardUsual | null, focus: Metric | null): { met: boolean; text: string } | null {
  if (!focus) return null;
  const line = reportLines(r, u).find((l) => l.id === focus);
  if (!line || line.mark === "none") return null;
  const met = line.mark !== "low";
  return { met, text: met ? `Focus met (${FOCUS_TEXT[focus].title.toLowerCase()}): ${line.text.charAt(0).toLowerCase()}${line.text.slice(1)}` : `Focus not met yet (${FOCUS_TEXT[focus].title.toLowerCase()}): ${line.text.charAt(0).toLowerCase()}${line.text.slice(1)}` };
}

/** The creator's usual Reel: medians of their last 20 judged Reels (same as the report cards). */
export function usualFromSeries(series: SeriesReel[]): CardUsual | null {
  const judged = series.filter((r) => !r.too_early).slice(-20);
  if (!judged.length) return null;
  const med = (xs: (number | null)[]) => {
    const v = xs.filter((x): x is number => x != null).sort((a, b) => a - b);
    if (!v.length) return null;
    const mid = Math.floor(v.length / 2);
    return v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2;
  };
  return {
    stay_pct: med(judged.map((r) => r.stay_pct)),
    avg_watch_ms: med(judged.map((r) => r.avg_watch_ms)),
    spread_per_1k: med(judged.map((r) => r.spread_per_1k)),
    views: med(judged.map((r) => r.views)),
    reels: judged.length,
  };
}

/** Hours since a date, for "posted 5 hours ago" and the 72-hour wait. */
export function hoursSince(iso: string | null | undefined, now = Date.now()): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / 3_600_000)) : null;
}
