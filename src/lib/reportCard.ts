/**
 * Reel Report Card: turns Instagram's numbers for one of your Reels into
 *   - 3 plain-language lines (hook, watch, spread), each marked against your own usual Reel,
 *   - one "fix this first" line, and
 *   - who saw it (followers vs new people).
 * Fixed rules only; nothing here is AI.
 */

export type Mark = "good" | "ok" | "low" | "none";

export interface CardReel {
  ig_media_id: string;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  saved: number | null;
  avg_watch_ms: number | null;
  skip_rate: number | null;
  stay_pct: number | null;
  spread_per_1k: number | null;
  too_early: boolean;
}

export interface CardUsual {
  stay_pct: number | null;
  avg_watch_ms: number | null;
  spread_per_1k: number | null;
  views: number | null;
  reels: number;
}

export interface CardLine {
  id: "hook" | "watch" | "spread";
  title: string;
  text: string;
  usual: string | null;
  mark: Mark;
}

const secs = (ms: number) => Math.round(ms / 100) / 10;
const fmt1 = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Compare with your usual: ±10% (relative) is "ok". */
function markVs(value: number | null, usual: number | null, minUsual = 0): Mark {
  if (value == null) return "none";
  if (usual == null || usual <= minUsual) return "ok";
  const ratio = value / usual;
  if (ratio >= 1.1) return "good";
  if (ratio <= 0.9) return "low";
  return "ok";
}

export function reportLines(r: CardReel, u: CardUsual | null): CardLine[] {
  const lines: CardLine[] = [];
  // Hook: share who kept watching past 3 seconds (Instagram reports the opposite, "skip rate").
  if (r.stay_pct != null) {
    const inTen = Math.round(r.stay_pct / 10);
    lines.push({
      id: "hook",
      title: "Hook",
      text: `${inTen} in 10 people kept watching past the first 3 seconds`,
      usual: u?.stay_pct != null ? `Your usual: ${Math.round(u.stay_pct / 10)} in 10` : null,
      mark: markVs(r.stay_pct, u?.stay_pct ?? null),
    });
  }
  if (r.avg_watch_ms != null) {
    lines.push({
      id: "watch",
      title: "Watch time",
      text: `People watched ${fmt1(secs(r.avg_watch_ms))} seconds on average`,
      usual: u?.avg_watch_ms != null ? `Your usual: ${fmt1(secs(u.avg_watch_ms))} seconds` : null,
      mark: markVs(r.avg_watch_ms, u?.avg_watch_ms ?? null),
    });
  }
  const spreadCount = (r.shares ?? 0) + (r.saved ?? 0);
  if (r.views != null && (r.shares != null || r.saved != null)) {
    const x = u?.spread_per_1k && r.spread_per_1k != null && u.spread_per_1k > 0 ? r.spread_per_1k / u.spread_per_1k : null;
    lines.push({
      id: "spread",
      title: "Shares & saves",
      text: `${spreadCount} ${spreadCount === 1 ? "person" : "people"} shared or saved it${x != null && x >= 1.5 ? `, ${fmt1(Math.round(x * 10) / 10)}× your usual` : ""}`,
      usual: u?.spread_per_1k != null ? `Your usual: ${fmt1(u.spread_per_1k)} per 1,000 views` : null,
      mark: markVs(r.spread_per_1k, u?.spread_per_1k ?? null, 0),
    });
  }
  return lines;
}

/** The one thing to change next time: the weakest of the three, or a "do more of this" when all are fine. */
export function reportFix(r: CardReel, lines: CardLine[]): string {
  if (r.too_early) return "Too early to judge. Reels keep growing for 2–3 days, so check back after 72 hours.";
  const low = (id: CardLine["id"]) => lines.find((l) => l.id === id)?.mark === "low";
  if (low("hook")) return "Most viewers left in the first 3 seconds. Next time, open on your strongest moment (the chorus or the riff), not the intro.";
  if (low("watch")) return "People stayed for the start but left midway. Trim slow parts and keep only the best section of the song.";
  if (low("spread")) return "Few people shared or saved it. End with a reason to: \"Send this to someone who loves this song\".";
  if (lines.length && lines.every((l) => l.mark === "good")) return "Strong all round. Make a part 2, or another song in the same style.";
  return "About your usual. Try one change next time: a stronger first 3 seconds is the quickest win.";
}

/** Per Reel, Instagram doesn't say who was a follower. If it reached more accounts than you have followers, the difference must be new people. */
export function newPeopleLine(reach: number | null, followers: number | null): string | null {
  if (reach == null || followers == null || reach <= followers) return null;
  const min = reach - followers;
  return `At least ${min.toLocaleString("en-IN")} of the ${reach.toLocaleString("en-IN")} accounts it reached didn't follow you, so Instagram showed it to new people.`;
}

export interface SplitSummary {
  newPct: number;
  headline: string;
  meaning: string;
}

/** Last 28 days: accounts reached, split into followers and new people. */
export function splitSummary(s: { follower: number | null; non_follower: number | null; days: number | null } | null): SplitSummary | null {
  if (!s || s.follower == null || s.non_follower == null) return null;
  const total = s.follower + s.non_follower;
  if (total <= 0) return null;
  const newPct = Math.round((s.non_follower / total) * 100);
  const inTen = Math.round(newPct / 10);
  const headline = `${inTen} in 10 accounts you reached didn't follow you`;
  let meaning: string;
  if (newPct >= 70) meaning = "Instagram is showing your Reels to new people, which is how you grow. Give them a reason to follow, like \"New cover every Friday, follow so you don't miss it\".";
  else if (newPct >= 40) meaning = "A healthy mix of followers and new people. Reels with stronger hooks and more shares reach more new people.";
  else meaning = "Mostly your followers see your Reels. To reach new people, work on the first 3 seconds and give viewers a reason to share.";
  return { newPct, headline, meaning };
}

/** Every number Instagram shows, in one plain line each (for "See all numbers"). */
export const NUMBER_MEANINGS: { key: keyof CardReel; label: string; meaning: string }[] = [
  { key: "views", label: "Views", meaning: "How many times the Reel was played, counting replays." },
  { key: "reach", label: "Accounts reached", meaning: "How many different people saw it at least once." },
  { key: "likes", label: "Likes", meaning: "Nice to have, but likes matter less for reach than shares and saves." },
  { key: "comments", label: "Comments", meaning: "People talking back. Replying to them helps the Reel." },
  { key: "shares", label: "Shares", meaning: "Sent to someone else: one of the strongest signals for reaching new people." },
  { key: "saved", label: "Saves", meaning: "Kept to watch again: tells Instagram the Reel is worth showing." },
  { key: "avg_watch_ms", label: "Average watch time", meaning: "How long people watched before moving on, on average." },
  { key: "skip_rate", label: "Skip rate", meaning: "Share of people who swiped away in the first 3 seconds. Lower is better." },
];
