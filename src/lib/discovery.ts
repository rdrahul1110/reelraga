import {
  GENRES,
  INSTRUMENTS,
  NICHE_PLANS,
  SUB_STYLES,
  TIME_WINDOWS,
  TREND_PULSE,
  VIDEOS,
  type Genre,
  type HookOption,
  type SetupType,
  type SubStyle,
  type TimeWindow,
  type TwistOption,
  type Video,
} from "@/data/mockData";

export const MIN_STYLES = 1;
export const MAX_STYLES = 3;
/** Below this many exact matches the CTA shows "X Exact + Y Close". */
export const EXACT_CTA_THRESHOLD = 6;
/** Below this many exact matches the feed also lists close matches. */
export const EXACT_FEED_THRESHOLD = 8;
/** Widen to older Reels when fewer than this many results exist. */
const MIN_RESULTS = 4;

export interface Niche {
  genre: Genre;
  subStyles: SubStyle[];
  window: TimeWindow;
}

export const FOLLOWER_TIERS = ["<1K", "1K–10K", "10K–50K", "50K+"] as const;
export type FollowerTier = (typeof FOLLOWER_TIERS)[number];
export const VIEW_TIERS = ["<1K", "1K–5K", "5K–20K", "20K+"] as const;
export type ViewTier = (typeof VIEW_TIERS)[number];
export const HIGHEST_TIERS = ["<5K", "5K–20K", "20K–100K", "100K+"] as const;
export type HighestTier = (typeof HIGHEST_TIERS)[number];

export interface Benchmark {
  followers: FollowerTier;
  exactFollowers: number | null;
  usualViews: ViewTier;
  highestViews: HighestTier | null;
  setup: SetupType;
}

export const DEFAULT_BENCHMARK: Benchmark = {
  followers: "1K–10K",
  exactFollowers: null,
  usualViews: "1K–5K",
  highestViews: null,
  setup: "phone",
};

// ── Formatting ───────────────────────────────────────────────
export function fmtCount(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    const r = k >= 100 ? Math.round(k) : Math.round(k * 10) / 10;
    return `${r}K`;
  }
  return String(Math.round(n));
}

export function fmtOutlier(score: number): string {
  return `${score >= 10 ? Math.round(score) : Math.round(score * 10) / 10}×`;
}

export function fmtDuration(sec: number): string {
  return `0:${String(sec).padStart(2, "0")}`;
}

export const genreLabel = (g: Genre) => GENRES.find((x) => x.id === g)?.label ?? g;
export const styleShort = (s: SubStyle) => SUB_STYLES.find((x) => x.id === s)?.short ?? s;
export const windowInfo = (w: TimeWindow) =>
  TIME_WINDOWS.find((x) => x.id === w) ?? { id: w, label: w, short: w, days: 30 };

export function nicheSummary(n: Niche): string {
  return `${genreLabel(n.genre)} · ${n.subStyles.map(styleShort).join(" + ")} · ${windowInfo(n.window).short}`;
}

// ── Sub-style selection rule (1 to 3) ────────────────────────
export interface ToggleResult {
  styles: SubStyle[];
  blocked: "min" | "max" | null;
}

export function toggleSubStyle(current: SubStyle[], style: SubStyle): ToggleResult {
  if (current.includes(style)) {
    if (current.length <= MIN_STYLES) return { styles: current, blocked: "min" };
    return { styles: current.filter((s) => s !== style), blocked: null };
  }
  if (current.length >= MAX_STYLES) return { styles: current, blocked: "max" };
  return { styles: [...current, style], blocked: null };
}

// ── Follower tiers ───────────────────────────────────────────
export function tierOf(followers: number): FollowerTier {
  if (followers < 1000) return "<1K";
  if (followers < 10000) return "1K–10K";
  if (followers < 50000) return "10K–50K";
  return "50K+";
}

export const tierIndex = (t: FollowerTier) => FOLLOWER_TIERS.indexOf(t);

export function userTier(b: Benchmark): FollowerTier {
  return b.exactFollowers !== null ? tierOf(b.exactFollowers) : b.followers;
}

/** "Similar stage" = the creator sits in the user's own follower bracket. */
export function isSimilarStage(video: Video, tier: FollowerTier): boolean {
  return tierOf(video.creator_followers) === tier;
}

// ── Matching ─────────────────────────────────────────────────
export interface MatchedVideo {
  video: Video;
  kind: "exact" | "close";
  matchedTags: number;
  note: string;
}

export interface MatchResult {
  exact: MatchedVideo[];
  close: MatchedVideo[];
}

export function matchNiche(n: Niche, videos: Video[] = VIDEOS): MatchResult {
  const days = windowInfo(n.window).days;
  const want = n.subStyles.length;
  const scored = videos
    .filter((v) => v.genre === n.genre)
    .map((v) => ({
      v,
      m: v.sub_styles.filter((s) => n.subStyles.includes(s)).length,
      inWindow: v.posted_days_ago <= days,
    }));

  const byOutlier = (a: { v: Video }, b: { v: Video }) => b.v.outlier_score - a.v.outlier_score;

  const exact: MatchedVideo[] = scored
    .filter((x) => x.inWindow && x.m === want)
    .sort(byOutlier)
    .map((x) => ({ video: x.v, kind: "exact", matchedTags: x.m, note: "Exact match" }));

  if (exact.length >= EXACT_FEED_THRESHOLD) return { exact, close: [] };

  const used = new Set(exact.map((e) => e.video.id));
  const close: MatchedVideo[] = [];
  const push = (list: typeof scored, note: (x: (typeof scored)[number]) => string) => {
    for (const x of list) {
      if (used.has(x.v.id)) continue;
      used.add(x.v.id);
      close.push({ video: x.v, kind: "close", matchedTags: x.m, note: note(x) });
    }
  };
  const sortClose = (a: (typeof scored)[number], b: (typeof scored)[number]) =>
    b.m - a.m || b.v.outlier_score - a.v.outlier_score;

  // 1. Same window, sharing some of the chosen styles (or other styles when only one is chosen).
  const minShared = want >= 2 ? 1 : 0;
  push(
    scored.filter((x) => x.inWindow && x.m < want && x.m >= minShared).sort(sortClose),
    (x) => (want >= 2 ? `${x.m} of ${want} tags` : "Same genre"),
  );

  // 2. Never a dead screen: widen to older Reels, then to the whole genre.
  if (exact.length + close.length < MIN_RESULTS) {
    push(
      scored.filter((x) => !x.inWindow && x.m >= 1).sort(sortClose),
      (x) => `${x.m === want ? "All" : `${x.m} of ${want}`} tags · ${x.v.posted_days_ago}d old`,
    );
  }
  if (exact.length + close.length < MIN_RESULTS) {
    push([...scored].sort(sortClose), () => "Same genre");
  }

  return { exact, close };
}

export function ctaLabel(exactCount: number, closeCount: number): string {
  if (exactCount >= EXACT_CTA_THRESHOLD) return `See ${exactCount} Matching Reels →`;
  if (exactCount === 0) return `See ${closeCount} Close Matches →`;
  return `See ${exactCount} Exact + ${closeCount} Close Matches →`;
}

export function trendPulse(n: Niche): { label: string; pct: number } {
  const pulse = TREND_PULSE[n.genre];
  const top = [...n.subStyles].sort((a, b) => pulse[b] - pulse[a]).slice(0, 2);
  const base = top.reduce((sum, s) => sum + pulse[s], 0) / Math.max(top.length, 1);
  const factor: Record<TimeWindow, number> = { latest: 0.35, "7d": 0.6, "30d": 1, "90d": 1.6 };
  const pct = Math.round((base * factor[n.window]) / 5) * 5;
  return { label: top.map(styleShort).join(" + "), pct };
}

// ── Feed ranking ─────────────────────────────────────────────
export type FeedSort = "stage" | "breakout" | "phone";

function stageScore(v: Video, b: Benchmark): number {
  const diff = tierIndex(tierOf(v.creator_followers)) - tierIndex(userTier(b));
  const tierPts = diff === 0 ? 3 : diff === 1 ? 2 : diff === -1 ? 1 : 0;
  const setupPts = v.setup_type === "phone" || b.setup === "mic" ? 1.5 : 0;
  return tierPts + setupPts + v.outlier_score / 10;
}

export function rankFeed(items: MatchedVideo[], sort: FeedSort, b: Benchmark): MatchedVideo[] {
  if (sort === "phone") {
    return items
      .filter((x) => x.video.setup_type === "phone")
      .sort((a, c) => c.video.outlier_score - a.video.outlier_score);
  }
  if (sort === "breakout") {
    return [...items].sort((a, c) => c.video.outlier_score - a.video.outlier_score);
  }
  return [...items].sort((a, c) => stageScore(c.video, b) - stageScore(a.video, b));
}

// ── Stage insight ────────────────────────────────────────────
function peersFor(genre: Genre, tier: FollowerTier): Video[] {
  const inGenre = VIDEOS.filter((v) => v.genre === genre);
  const t = tierIndex(tier);
  const peers = inGenre.filter((v) => {
    const d = tierIndex(tierOf(v.creator_followers)) - t;
    return d === 0 || d === 1;
  });
  return peers.length > 0 ? peers : inGenre;
}

export function stageInsight(genre: Genre, tier: FollowerTier) {
  const peers = peersFor(genre, tier);
  const avgUsual = peers.reduce((s, v) => s + v.creator_usual_views, 0) / Math.max(peers.length, 1);
  const top = [...peers].sort((a, b) => b.outlier_score - a.outlier_score).slice(0, 3);
  const views = top.map((v) => v.views);
  const outliers = peers.map((v) => v.outlier_score);
  return {
    avgUsual,
    low: Math.min(...views),
    high: Math.max(...views),
    minOutlier: Math.min(...outliers),
    maxOutlier: Math.max(...outliers),
  };
}

// ── Plan ────────────────────────────────────────────────────
export interface BuiltPlan {
  hooks: HookOption[];
  twists: TwistOption[];
  references: Video[];
  lengthRange: string;
  framing: string;
  caption: string;
  hashtags: string[];
  postingWindow: string;
  shootMinutes: number;
  proofs: { title: string; detail: string }[];
}

export function buildPlan(n: Niche, b: Benchmark): BuiltPlan {
  const plan = NICHE_PLANS[n.genre];
  const { exact, close } = matchNiche(n);
  const winners = [...exact, ...close]
    .map((m) => m.video)
    .sort((a, c) => c.outlier_score - a.outlier_score)
    .slice(0, 6);
  const references = winners.slice(0, 3);
  const durations = references.map((v) => v.duration_sec);
  const lo = Math.max(10, Math.floor((Math.min(...durations) - 2) / 1));
  const hi = Math.ceil(Math.max(...durations) + 2);
  const song = references[0]?.song ?? "your song";
  const bp = plan.execution_blueprint;

  const styleTags = n.subStyles.map((s) => {
    const tag = SUB_STYLES.find((x) => x.id === s)?.tag ?? s;
    return `#${bp.hashtag_prefix}${tag}`;
  });
  const hashtags = [...styleTags, ...bp.base_hashtags].slice(0, 5);

  const phoneCount = winners.filter((v) => v.setup_type === "phone").length;
  const avgDur = Math.round(winners.reduce((s, v) => s + v.duration_sec, 0) / Math.max(winners.length, 1));
  const insight = stageInsight(n.genre, userTier(b));

  return {
    hooks: plan.hooks,
    twists: plan.twists,
    references,
    lengthRange: `${lo}–${hi} seconds`,
    framing: b.setup === "phone" ? bp.framing_phone : bp.framing_mic,
    caption: bp.caption_starter.replace("{song}", song),
    hashtags,
    postingWindow: bp.posting_window,
    shootMinutes: b.setup === "phone" ? 25 : 40,
    proofs: [
      {
        title: b.setup === "phone" ? "Phone audio works here" : "Your mic setup is a bonus here",
        detail: `${phoneCount} of the top ${winners.length} winning Reels in this niche used raw phone mics.`,
      },
      {
        title: "Short & fast to record",
        detail: `Winners averaged ${avgDur} seconds — just 1 verse or chorus.`,
      },
      {
        title: "Creators your size break out here",
        detail: `Pages in your follower tier hit ${fmtOutlier(insight.minOutlier)}–${fmtOutlier(insight.maxOutlier)} usual views with this format.`,
      },
    ],
  };
}

export function findVideo(id: string): Video | undefined {
  return VIDEOS.find((v) => v.id === id);
}

// ── Feed shaping: song diversity cap + pattern clusters ─────
export const MAX_SAME_SONG = 2;
export const MIN_CLUSTER = 3;

/** Normalised song key; null for blank or generic "Original audio" so they never collapse together. */
export function songKey(song: string): string | null {
  const k = song
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  if (!k || k.includes("original audio") || k === "original sound") return null;
  return k;
}

/** Keeps at most `max` cards per song title, in order. */
export function capSongRepeats<T extends { video: Video }>(items: T[], max = MAX_SAME_SONG): T[] {
  const counts = new Map<string, number>();
  return items.filter((m) => {
    const key = songKey(m.video.song);
    if (key === null) return true;
    const n = (counts.get(key) ?? 0) + 1;
    counts.set(key, n);
    return n <= max;
  });
}

export type FeedSegment<T> =
  | { kind: "cluster"; style: SubStyle; header: string; items: T[] }
  | { kind: "single"; item: T };

export const primaryStyle = (v: Video): SubStyle | null => v.sub_styles[0] ?? null;

function majority<K>(keys: K[]): K | null {
  const counts = new Map<K, number>();
  for (const k of keys) counts.set(k, (counts.get(k) ?? 0) + 1);
  let best: K | null = null;
  let bestN = 0;
  for (const [k, n] of counts) if (n > bestN) [best, bestN] = [k, n];
  return bestN * 2 > keys.length ? best : null;
}

export function clusterHeader(videos: Video[], style: SubStyle, tier: FollowerTier): string {
  const inst = style === "a-cappella" ? null : majority(videos.map((v) => v.instrument));
  const noun = inst ? (INSTRUMENTS.find((i) => i.id === inst)?.noun ?? "") : "";
  const phones = videos.filter((v) => v.setup_type === "phone").length;
  const setup =
    phones === videos.length ? "Phone-shot" : phones === 0 ? "Mic setup" : phones * 2 > videos.length ? "Mostly phone-shot" : "Mostly mic";
  return `${[styleShort(style), noun, "covers"].filter(Boolean).join(" ")} · ${setup} · Breaking out for ${tier} accounts`;
}

/**
 * Groups cards that share a primary sub-style when at least `min` do; the group
 * appears where its first card ranked. Smaller groups stay as single cards.
 */
export function clusterFeed<T extends { video: Video }>(items: T[], tier: FollowerTier, min = MIN_CLUSTER): FeedSegment<T>[] {
  const groups = new Map<SubStyle, T[]>();
  for (const m of items) {
    const s = primaryStyle(m.video);
    if (s) groups.set(s, [...(groups.get(s) ?? []), m]);
  }
  const out: FeedSegment<T>[] = [];
  const emitted = new Set<SubStyle>();
  for (const m of items) {
    const s = primaryStyle(m.video);
    const group = s ? groups.get(s) : undefined;
    if (s && group && group.length >= min) {
      if (emitted.has(s)) continue;
      emitted.add(s);
      out.push({ kind: "cluster", style: s, header: clusterHeader(group.map((g) => g.video), s, tier), items: group });
    } else {
      out.push({ kind: "single", item: m });
    }
  }
  return out;
}
