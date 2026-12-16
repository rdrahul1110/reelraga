import { queryOptions } from "@tanstack/react-query";
import { createClient, FunctionsHttpError } from "@supabase/supabase-js";

/**
 * Instagram connect (beta). Uses its own Supabase client with a saved session: a quiet
 * device account (anonymous sign-in) that the Instagram connection belongs to. The rest of the
 * app keeps using the session-less client in `supabase.ts`.
 * The Instagram token never reaches the browser; the `ig-auth` edge function stores it encrypted.
 */

const SUPABASE_URL = "https://zqadvmfyksqnlgdvxphw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_lB2A8hW15R0d5Woj1SphzQ_IOZhYv3X";

export const authClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "riyaz-auth" },
});

export interface IgConnection {
  connected: boolean;
  username?: string;
  name?: string;
  profile_picture_url?: string | null;
  followers?: number | null;
  media_count?: number | null;
  status?: string;
  connected_at?: string;
  last_synced_at?: string | null;
  token_expires_at?: string | null;
}

/** Signs this device in quietly the first time, so the connection has an owner. */
export async function ensureSession(): Promise<void> {
  const { data } = await authClient.auth.getSession();
  if (data.session) return;
  const { error } = await authClient.auth.signInAnonymously();
  if (error) throw new Error("We couldn't start a session on this device. Please reload and try again.");
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  await ensureSession();
  const { data, error } = await authClient.functions.invoke("ig-auth", { body });
  if (error) {
    let message = "Something went wrong. Please try again.";
    if (error instanceof FunctionsHttpError) {
      try {
        const j = (await error.context.json()) as { message?: string };
        if (j.message) message = j.message;
      } catch {
        /* keep the default message */
      }
    }
    throw new Error(message);
  }
  return data as T;
}

/** Sends the creator to Meta's login screen. */
export async function startConnect(): Promise<void> {
  const { url } = await call<{ url: string }>({ action: "start" });
  window.location.assign(url);
}

export const finishConnect = (code: string, state: string) => call<IgConnection>({ action: "callback", code, state });

export async function getMyConnection(): Promise<IgConnection> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return { connected: false };
  const { data: c, error } = await authClient.rpc("get_my_ig_connection");
  if (error) throw new Error(error.message);
  return c as IgConnection;
}

export async function disconnect(): Promise<void> {
  const { error } = await authClient.rpc("disconnect_my_instagram");
  if (error) throw new Error(error.message);
}

export const myConnectionQuery = queryOptions({ queryKey: ["ig-connection"], queryFn: getMyConnection, staleTime: 30_000 });

export interface IgReport {
  created_at: string;
  verdict: string;
  fixes: { title: string; why: string; effort: string }[];
  next_shoot: { idea: string; opening: string; why: string } | null;
  key_stats: {
    reels_analysed?: number;
    usual?: { views?: number; skip?: number; watch_s?: number };
    hook_split?: { views_good_hook?: number; views_weak_hook?: number };
  } | null;
}

async function getMyReport(): Promise<IgReport | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_ig_report");
  if (error) throw new Error(error.message);
  return (r as IgReport | null) ?? null;
}

export const myReportQuery = queryOptions({ queryKey: ["ig-report"], queryFn: getMyReport, staleTime: 60_000 });

/* ---------- First session after connecting: reveal + first mission ---------- */

export interface IgReelStat {
  ig_media_id: string;
  caption: string | null;
  permalink: string | null;
  thumbnail_url: string | null;
  views: number | null;
  skip: number | null;
  watch_s: number | null;
  shares_per_1k: number | null;
  x_usual: number | null;
}

export interface IgLever {
  area: string;
  win: string;
  lose: string;
  win_n: number;
  lose_n: number;
  win_views: number;
  lose_views: number;
  win_skip: number;
  lose_skip: number;
  lift: number;
}

export interface IgMissionItem {
  area: string;
  text: string;
  why: string;
}

export interface IgFirstWin {
  ready: boolean;
  creator?: { username?: string; followers?: number };
  reels_analysed?: number;
  tags_ready?: boolean;
  confidence?: string;
  usual?: { views?: number; skip?: number; watch_s?: number; shares_per_1k?: number };
  best?: IgReelStat & { reach?: number | null };
  weakest?: IgReelStat;
  best_why?: string | null;
  best_hook_line?: string | null;
  top3_shared?: string[];
  reach_x_followers?: number | null;
  best_shares_x?: number | null;
  levers?: IgLever[];
  leak?: {
    headline: string;
    usual_skip: number;
    causes: { win: string; lose: string; win_skip: number; lose_skip: number; gap: number }[];
    cost: { win: string; lose: string; win_views: number; lose_views: number; lift: number } | null;
  };
  mission?: { title: string; items: IgMissionItem[]; target_skip: number };
  covers?: string[];
}

export async function getMyFirstWin(): Promise<IgFirstWin | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_first_win");
  if (error) throw new Error(error.message);
  return (r as IgFirstWin | null) ?? null;
}

/** Pulls the creator's Reels and stats from Instagram now (instead of waiting for the nightly run). */
export async function syncMyReels(): Promise<void> {
  await ensureSession();
  const { error } = await authClient.functions.invoke("ig-sync", { body: {} });
  if (error) throw new Error("We couldn't read your Reels just now. We'll try again tonight.");
}

export async function saveOnboarding(goal: string, shoots: string, content: string): Promise<void> {
  const { error } = await authClient.rpc("save_my_onboarding", { p_goal: goal, p_shoots: shoots, p_content: content });
  if (error) throw new Error(error.message);
}

export async function acceptMission(kind: string, title: string, detail: string, source: string | null): Promise<void> {
  const { error } = await authClient.rpc("accept_my_mission", { p_kind: kind, p_title: title, p_detail: detail, p_source: source ?? "" });
  if (error) throw new Error(error.message);
}

/** The mission list shown to the creator: the opening line already covers "text on screen", and five steps is the most anyone acts on. */
export function missionSteps(items: IgMissionItem[] | undefined, max = 5): IgMissionItem[] {
  const list = items ?? [];
  const hasOpening = list.some((i) => i.area === "opening");
  return list.filter((i) => !(hasOpening && i.area === "text")).slice(0, max);
}

/** The creator's "Reel DNA": up to four short lines describing what their winning Reels have in common. */
export function dnaTraits(d: IgFirstWin): string[] {
  const shared = new Set(d.top3_shared ?? []);
  const wins = new Set((d.levers ?? []).map((l) => l.win));
  const out: string[] = [];
  const song = [shared.has("a famous classic") ? "Famous" : null, shared.has("Bollywood") ? "Bollywood" : null].filter(Boolean).join(" ");
  if (song) out.push(`${song} ${shared.has("a famous classic") ? "classics" : "songs"}${shared.has("on the chorus") ? ", on the chorus" : ""}`);
  else if (wins.has("Playing the chorus")) out.push("Plays the chorus, not the solo");
  if (shared.has("opened with a text line") || wins.has("Opening with a text line")) out.push("Opens with a playful line");
  if (wins.has("Daylight")) out.push("Shot in daylight");
  else if (wins.has("A dim room")) out.push("Dim, moody light");
  if (wins.has("Balcony or outdoors")) out.push("On the balcony, not the bedroom");
  return out.slice(0, 4);
}

/* ---------- Trend Gap: creators like you vs you ---------- */

export interface IgGapRow {
  field: string;
  label: string;
  value: string;
  peers_pct: number;
  normal_pct: number;
  my_pct: number;
  lift?: number;
  trend_pts: number | null;
  fix: string;
  examples: { handle: string; permalink: string | null; thumb: string | null }[];
}

export interface IgTrendGap {
  ready: boolean;
  peer_breakouts?: number;
  peer_creators?: number;
  my_reels?: number;
  do_more?: IgGapRow[];
  stop_doing?: IgGapRow[];
  different?: { field: string; label: string; peers_value: string; peers_pct: number; my_value: string; my_pct: number }[];
  matching?: { field: string; label: string; value: string; peers_pct: number; my_pct: number }[];
  skipped_for_you?: { label: string; value: string; peers_pct: number; my_views_with: number; my_views_without: number }[];
  recipe?: { items: { label: string; value: string; peers_pct: number; in_my_last: boolean }[]; my_last_hits: number; my_avg_hits: number | null };
}

export async function getMyTrendGap(): Promise<IgTrendGap | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_trend_gap");
  if (error) throw new Error(error.message);
  return (r as IgTrendGap | null) ?? null;
}

export const myTrendGapQuery = queryOptions({ queryKey: ["ig-trend-gap"], queryFn: getMyTrendGap, staleTime: 5 * 60_000 });

/* ---------- Twin Reel: theirs broke out, yours didn't ---------- */

export interface IgTwinDiff {
  field: string;
  label: string;
  mine: string;
  theirs: string;
  why: string;
  fix: string;
}

export interface IgTwin {
  mine: { ig_media_id: string; caption: string | null; thumb: string | null; permalink: string | null; views: number; skip: number | null; x_usual: number };
  theirs: { handle: string; followers: number | null; permalink: string | null; thumb: string | null; views: number; x_usual: number | null; notes: string | null };
  same: string[];
  diffs: IgTwinDiff[];
}

export interface IgTwins {
  ready: boolean;
  usual_views?: number;
  twins?: IgTwin[];
}

async function getMyTwins(): Promise<IgTwins | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_twins");
  if (error) throw new Error(error.message);
  return (r as IgTwins | null) ?? null;
}

export const myTwinsQuery = queryOptions({ queryKey: ["ig-twins"], queryFn: getMyTwins, staleTime: 5 * 60_000 });

/** A song the creator's own followers asked for in comments (Instagram connected users only). */
export interface SongRequest {
  song_key: string;
  title: string;
  artist: string | null;
  /** How many different comments asked for it. */
  asks: number;
  last_asked: string | null;
  preview_url: string | null;
  artwork_url: string | null;
  youtube_id: string | null;
  vocal_difficulty: string | null;
  guitar_hook: string | null;
  mood: string | null;
}

export interface MySongRequests {
  checked_comments: number;
  requests: SongRequest[];
}

export async function getMySongRequests(): Promise<MySongRequests | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_song_requests");
  if (error) throw new Error(error.message);
  return (r as MySongRequests | null) ?? null;
}

export const mySongRequestsQuery = queryOptions({ queryKey: ["ig-song-requests"], queryFn: getMySongRequests, staleTime: 10 * 60_000 });

/** Report cards for the creator's own Reels (Instagram connected only). Numbers come straight from Instagram. */
export interface MyReelCards {
  followers: number | null;
  usual: { stay_pct: number | null; avg_watch_ms: number | null; spread_per_1k: number | null; views: number | null; reels: number } | null;
  split: { follower: number | null; non_follower: number | null; days: number | null } | null;
  reels: (import("./reportCard").CardReel & {
    permalink: string | null;
    thumbnail_url: string | null;
    caption: string | null;
    posted_at: string | null;
  })[];
}

export async function getMyReelCards(): Promise<MyReelCards | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_reel_cards");
  if (error) throw new Error(error.message);
  return (r as MyReelCards | null) ?? null;
}

export const myReelCardsQuery = queryOptions({ queryKey: ["ig-reel-cards"], queryFn: getMyReelCards, staleTime: 10 * 60_000 });

/* ---------- Post -> improve -> post loop ---------- */

export interface LoopPlan {
  id: number;
  source_video_id: string;
  song_title: string | null;
  saved_at: string;
  status: "waiting" | "suggested" | "confirmed";
  reel: (import("./loop").SeriesReel & { permalink: string | null; thumbnail_url: string | null; caption: string | null }) | null;
}

export interface MyLoop {
  plans: LoopPlan[];
  recent_reels: { ig_media_id: string; caption: string | null; thumbnail_url: string | null; posted_at: string | null }[];
  series: import("./loop").SeriesReel[];
}

export async function getMyLoop(): Promise<MyLoop | null> {
  const { data } = await authClient.auth.getSession();
  if (!data.session) return null;
  const { data: r, error } = await authClient.rpc("get_my_loop");
  if (error) throw new Error(error.message);
  return (r as MyLoop | null) ?? null;
}

export const myLoopQuery = queryOptions({ queryKey: ["ig-loop"], queryFn: getMyLoop, staleTime: 5 * 60_000 });

export async function trackMyPlan(sourceVideoId: string, song: string | null): Promise<void> {
  const { error } = await authClient.rpc("track_my_plan", { p_source_video_id: sourceVideoId, p_song: song });
  if (error) throw new Error(error.message);
}

export async function answerMyPlan(planId: number, yes: boolean, igMediaId?: string): Promise<void> {
  const { error } = await authClient.rpc("answer_my_plan", { p_plan_id: planId, p_yes: yes, p_ig_media_id: igMediaId ?? null });
  if (error) throw new Error(error.message);
}

export async function untrackMyPlan(planId: number): Promise<void> {
  const { error } = await authClient.rpc("untrack_my_plan", { p_plan_id: planId });
  if (error) throw new Error(error.message);
}
