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

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const TEN_MIN = 10 * 60 * 1000;
/** One Reel in the mix of every niche. */
export type BrowseReel = Pick<PickReel, "video_id" | "handle" | "thumb" | "views" | "followers" | "reach_x" | "page"> & { niche: AppNiche; posted_at: string | null };
export const allReelsQuery = queryOptions({ queryKey: ["all-reels"], queryFn: () => rpc<BrowseReel[]>("get_all_niche_reels"), staleTime: TEN_MIN });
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
export type HandleReason = "cant_read" | "no_reels" | "bad_handle" | "busy" | "daily_limit" | "bad_request" | "error" | "reading";
export type HandleResult =
  | { ok: true; handle: string; followers: number | null; reels_read: number; usual_views: number | null; best_views: number | null; niche: AppNiche | null; picks: PickReel[]; seems?: string | null; profile?: { name: string | null; pic: string | null }; best?: { link: string; views: number; day: string; thumb: string | null } | null }
  | { ok: false; reason: HandleReason };

/** "@name", "name" or a pasted profile link → "name". */
export function cleanHandle(raw: string): string {
  const t = raw.trim().toLowerCase();
  return (/instagram\.com\/([\w.]+)/.exec(t)?.[1] ?? t).replace(/^@+/, "").replace(/\/+$/, "");
}
export const handleOk = (h: string) => /^[a-z0-9._]{1,30}$/.test(h);

/** Not a problem, just slow: the account is being read the longer way. */
export const stillReading = (r: HandleResult | undefined): boolean => r?.ok === false && r.reason === "reading";
export const handlePicksQuery = (handle: string, niche: AppNiche | null) =>
  queryOptions({
    queryKey: ["handle-picks", handle, niche],
    queryFn: async (): Promise<HandleResult> => {
      const { data, error } = await supabase.functions.invoke("handle-picks", { body: { handle, niche, slow: true, session_id: getSessionId() } });
      if (error) return { ok: false, reason: "error" };
      return data as HandleResult;
    },
    // A personal account takes about a minute to read: ask again until it's ready (the server gives up after 5 minutes).
    refetchInterval: (q) => (stillReading(q.state.data) ? 6000 : false),
    refetchIntervalInBackground: true,
    staleTime: (q) => (stillReading(q.state.data) ? 0 : 60 * 60 * 1000),
    retry: false,
  });
/* ---------- A kind of Reel we don't study yet: they name creators, we find those creators' breakout Reels ---------- */
export interface NamedPick { handle: string; followers: number | null; link: string; views: number; times: number; usual_views: number | null; thumb: string | null }
export type NamedResult = { ok: true; picks: NamedPick[]; creators: { handle: string; status: string }[] } | { ok: false; reason: HandleReason };
/** "a,b,c" in the address, so Back and refresh keep the result. */
export const namesFrom = (c: string | undefined): string[] => [...new Set((c ?? "").split(",").map(cleanHandle).filter(handleOk))].slice(0, 3);
export const namedPicksQuery = (names: string[], about: string | null) =>
  queryOptions({
    queryKey: ["named-picks", names.join(","), about],
    queryFn: async (): Promise<NamedResult> => {
      const { data, error } = await supabase.functions.invoke("named-picks", { body: { names, about, session_id: getSessionId() } });
      if (error) return { ok: false, reason: "error" };
      return data as NamedResult;
    },
    staleTime: 60 * 60 * 1000,
    retry: false,
  });

/** Only after they said "yes, that's me": someone else's numbers must never become theirs. */
export function rememberMe(r: Extract<HandleResult, { ok: true }>): void {
  myHandleStore.set({ handle: r.handle, usual_views: r.usual_views, followers: r.followers, yes: true });
  // "Did it work?" compares with their usual, so remember it for them.
  profileStore.set(cleanProfile({ ...(profileStore.get() ?? {}), followers: r.followers, followers_exact: r.followers != null, usual_views: r.usual_views }));
}
/** "yes" = they confirmed the account. Handles saved before we asked don't have it, so those people are asked too. */
export const myHandleStore = createLocalStore<{ handle: string; usual_views: number | null; followers: number | null; yes?: boolean } | null>("rr_my_handle", null);
export const isMine = (m: { handle: string; yes?: boolean } | null | undefined, handle: string) => m?.handle === handle && m.yes === true;
/** Typing a handle always asks "Is this your account?" again, even for the same one. */
export function askAgain(): void {
  const m = myHandleStore.get();
  if (m?.yes) myHandleStore.set({ ...m, yes: false });
}
