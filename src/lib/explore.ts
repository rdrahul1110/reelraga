import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase";
import { isStyleNiche, openFreeApp, type AppNiche, type LandingNiche } from "./landing";
import { cleanProfile, createLocalStore, getSessionId, profileStore } from "./local";

/** The five niches we have Reels for. */
export const APP_NICHES: { id: AppNiche; label: string }[] = [
  { id: "fitness", label: "Fitness" },
  { id: "fashion", label: "Fashion" },
  { id: "grwm", label: "GRWM" },
  { id: "singing", label: "Singing" },
  { id: "guitar", label: "Guitar" },
];
export const nicheLabel = (n: string | null | undefined) => APP_NICHES.find((x) => x.id === n)?.label ?? "";
export const isAppNiche = (n: unknown): n is AppNiche => APP_NICHES.some((x) => x.id === n);

/** One Reel we can recommend, whatever the niche. */
export interface PickReel {
  video_id: string;
  handle: string;
  thumb: string | null;
  views: number;
  followers: number | null;
  reach_x: number;
  /** Which "why it worked" screen it opens. */
  page: "style" | "reel";
  taste?: string;
  /** Its opening line, only when we checked it is the creator's own words (never lyrics). */
  line: string | null;
  song: string | null;
  watched: boolean;
  why?: string;
}
export interface GuessRound {
  n: number;
  followers: number;
  why: string;
  win: { video_id: string; line: string; views: number; thumb: string | null };
  lose: { line: string; views: number; thumb: string | null };
}
export interface OpeningLine {
  video_id: string;
  kind: "talk" | "me" | "wait";
  line: string;
  views: number;
  followers: number;
  handle: string;
  thumb: string | null;
  /** Its script questions are written, so "Make it mine" works. */
  script_ready: boolean;
}

/** A cover on the landing page. Which Reels appear is hand-picked in the database; the numbers are live. */
export interface WallReel {
  video_id: string;
  handle: string;
  niche: AppNiche;
  page: "style" | "reel";
  thumb: string;
  views: number;
  followers: number;
  hero: boolean;
}
export interface LandingWall {
  reels: WallReel[];
  niches: Partial<Record<AppNiche, { reels: number; creators: number }>>;
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const TEN_MIN = 10 * 60 * 1000;
export const guessRoundsQuery = queryOptions({ queryKey: ["guess-rounds"], queryFn: () => rpc<GuessRound[]>("get_guess_rounds"), staleTime: TEN_MIN });
export const landingWallQuery = queryOptions({ queryKey: ["landing-wall"], queryFn: () => rpc<LandingWall>("get_landing_wall"), staleTime: TEN_MIN });
export const exploreCardsQuery = (niche: AppNiche) => queryOptions({ queryKey: ["explore-cards", niche], queryFn: () => rpc<PickReel[]>("get_explore_cards", { p_niche: niche, p_limit: 20 }), staleTime: TEN_MIN });
export const openingLinesQuery = (niche: string) => queryOptions({ queryKey: ["opening-lines", niche], queryFn: () => rpc<OpeningLine[]>("get_opening_lines", { p_niche: niche }), staleTime: TEN_MIN });

/* ---------- Taste: learned from a few taps, on this device only ---------- */
export const TASTE_CARDS = 5;
export interface Taste {
  niche?: AppNiche;
  liked: { id: string; taste: string }[];
  passed: string[];
}
export const EMPTY_TASTE: Taste = { liked: [], passed: [] };
export const tasteStore = createLocalStore<Taste>("rr_taste", EMPTY_TASTE);

const TASTE_WORDS: Record<string, Record<string, string>> = {
  fitness: { talk: "You like lines that talk straight to you", me: 'You like "that\'s so me" moments', wait: "You like a slow build-up" },
  style: { reveal: "You like a good reveal", talk: "You like Reels that talk to you", moment: "You like everyday moments", look: "You like seeing the look first" },
  music: { love: "You like love songs", sad: "You like sad songs", old: "You like old favourites", fun: "You like upbeat songs" },
};
const tasteGroup = (niche: AppNiche) => (niche === "fitness" ? "fitness" : isStyleNiche(niche) ? "style" : "music");

/** The kind they liked most. A tie goes to the one they liked first. */
export function topTaste(liked: Taste["liked"]): string | null {
  const n = new Map<string, number>();
  for (const l of liked) n.set(l.taste, (n.get(l.taste) ?? 0) + 1);
  let best: string | null = null;
  for (const [k, v] of n) if (best === null || v > (n.get(best) ?? 0)) best = k;
  return best;
}
export function tasteLine(niche: AppNiche, liked: Taste["liked"]): string {
  const t = topTaste(liked);
  return (t && TASTE_WORDS[tasteGroup(niche)]?.[t]) || "None of those? Here's a mix instead";
}
/** Three Reels to start with: their kind first, nothing they turned down, one per creator while we can. */
export function tastePicks(cards: PickReel[], taste: Taste, count = 3): PickReel[] {
  const top = topTaste(taste.liked);
  const likedIds = new Set(taste.liked.map((l) => l.id));
  const passed = new Set(taste.passed);
  const score = (c: PickReel) => (c.taste === top ? 4 : 0) + (likedIds.has(c.video_id) ? 2 : 0) + (c.watched ? 1 : 0);
  const ranked = cards.filter((c) => !passed.has(c.video_id)).map((c, i) => ({ c, i })).sort((a, b) => score(b.c) - score(a.c) || a.i - b.i).map((x) => x.c);
  const seen = new Set<string>();
  const first = ranked.filter((c) => !seen.has(c.handle) && seen.add(c.handle));
  return [...first, ...ranked.filter((c) => !first.includes(c))].slice(0, count);
}

/** Going into the app through "Let me explore": opens the free app on this device in that niche. */
export function enterNiche(niche: AppNiche): void {
  openFreeApp(niche as LandingNiche);
}

/* ---------- "Pick Reels for me": a handle, nothing else ---------- */
export type HandleReason = "cant_read" | "no_reels" | "bad_handle" | "busy" | "daily_limit" | "bad_request" | "error";
export type HandleResult =
  | { ok: true; handle: string; followers: number | null; reels_read: number; usual_views: number | null; best_views: number | null; niche: AppNiche | null; picks: PickReel[] }
  | { ok: false; reason: HandleReason };

/** "@name", "name" or a pasted profile link → "name". */
export function cleanHandle(raw: string): string {
  const t = raw.trim().toLowerCase();
  return (/instagram\.com\/([\w.]+)/.exec(t)?.[1] ?? t).replace(/^@+/, "").replace(/\/+$/, "");
}
export const handleOk = (h: string) => /^[a-z0-9._]{1,30}$/.test(h);

export const handlePicksQuery = (handle: string, niche: AppNiche | null) =>
  queryOptions({
    queryKey: ["handle-picks", handle, niche],
    queryFn: async (): Promise<HandleResult> => {
      const { data, error } = await supabase.functions.invoke("handle-picks", { body: { handle, niche, session_id: getSessionId() } });
      if (error) return { ok: false, reason: "error" };
      const r = data as HandleResult;
      if (r.ok) {
        myHandleStore.set({ handle: r.handle, usual_views: r.usual_views, followers: r.followers });
        // "Did it work?" compares with their usual, so remember it for them.
        profileStore.set(cleanProfile({ ...(profileStore.get() ?? {}), followers: r.followers, usual_views: r.usual_views }));
      }
      return r;
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  });
export const myHandleStore = createLocalStore<{ handle: string; usual_views: number | null; followers: number | null } | null>("rr_my_handle", null);
