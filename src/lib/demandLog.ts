import type { Genre, SetupType, SubStyle, TimeWindow } from "@/data/mockData";
import type { FollowerTier } from "./discovery";

export type CardFeedback = "love" | "not_my_style" | "cant_sing" | "made_one";

export const FEEDBACK_OPTIONS: { id: CardFeedback; emoji: string; label: string }[] = [
  { id: "love", emoji: "❤️", label: "Love" },
  { id: "not_my_style", emoji: "🚫", label: "Not my style" },
  { id: "cant_sing", emoji: "🎵", label: "Can't sing this" },
  { id: "made_one", emoji: "✅", label: "I made one like this" },
];

/** Filter context shared by every row (mirrors the future `user_demand_logs` table). */
export interface DemandContext {
  genre: Genre;
  selected_styles: SubStyle[];
  time_window: TimeWindow;
  follower_tier: FollowerTier;
  setup: SetupType;
  exact_match_count: number;
}

export interface DemandRow extends DemandContext {
  event_type: "card_feedback" | "thin_niche";
  video_id: string | null;
  feedback: CardFeedback | null;
  created_at: string;
}

export const DEMAND_QUEUE_KEY = "swarpulse_demand_queue";
const THIN_LOGGED_KEY = "swarpulse_thin_logged";
const MAX_QUEUE = 200;

type Sender = (rows: DemandRow[]) => Promise<void>;
let sender: Sender | null = null;
let flushing = false;

/** Plug in a backend insert later; queued rows are sent then. */
export function setDemandSender(s: Sender | null) {
  sender = s;
  void flushDemandQueue();
}

function readQueue(): DemandRow[] {
  try {
    const raw = window.localStorage.getItem(DEMAND_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as DemandRow[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(rows: DemandRow[]) {
  try {
    window.localStorage.setItem(DEMAND_QUEUE_KEY, JSON.stringify(rows));
  } catch {
    // storage blocked — drop silently, never break the UI
  }
}

export async function flushDemandQueue() {
  if (!sender || flushing || typeof window === "undefined") return;
  const batch = readQueue();
  if (batch.length === 0) return;
  flushing = true;
  try {
    await sender(batch);
    writeQueue(readQueue().slice(batch.length));
  } catch {
    // keep rows queued for the next try
  } finally {
    flushing = false;
  }
}

/** Fire-and-forget: queue locally, then try to send. Never throws. */
export function logDemand(row: Omit<DemandRow, "created_at">) {
  if (typeof window === "undefined") return;
  try {
    writeQueue([...readQueue(), { ...row, created_at: new Date().toISOString() }].slice(-MAX_QUEUE));
    void flushDemandQueue();
  } catch {
    // never break the UI
  }
}

// ── Thin-niche dedupe ────────────────────────────────────────
export function thinNicheKey(ctx: DemandContext, filter: string): string {
  return [ctx.genre, [...ctx.selected_styles].sort().join("+"), ctx.time_window, ctx.follower_tier, ctx.setup, filter].join("|");
}

/** Returns a function that is true only the first time it sees a key. */
export function createOnceSet(seed: Iterable<string> = []) {
  const seen = new Set(seed);
  return (key: string) => {
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  };
}

let thinOnce: ((key: string) => boolean) | null = null;

/** Logs one thin_niche row per filter combo per browser session. */
export function logThinNicheOnce(ctx: DemandContext, filter: string): boolean {
  if (typeof window === "undefined") return false;
  let seed: string[] = [];
  try {
    seed = JSON.parse(window.sessionStorage.getItem(THIN_LOGGED_KEY) ?? "[]") as string[];
  } catch {
    seed = [];
  }
  thinOnce ??= createOnceSet(seed);
  const key = thinNicheKey(ctx, filter);
  if (!thinOnce(key)) return false;
  try {
    window.sessionStorage.setItem(THIN_LOGGED_KEY, JSON.stringify([...seed.filter((k) => k !== key), key]));
  } catch {
    // ignore
  }
  logDemand({ ...ctx, exact_match_count: 0, event_type: "thin_niche", video_id: null, feedback: null });
  return true;
}
