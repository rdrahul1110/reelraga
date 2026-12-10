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

export interface IgFirstWin {
  ready: boolean;
  creator?: { username?: string; followers?: number };
  reels_analysed?: number;
  confidence?: string;
  usual?: { views?: number; skip?: number; watch_s?: number; shares_per_1k?: number };
  best?: IgReelStat;
  weakest?: IgReelStat;
  reason?: { kind: string; headline: string; stat: string; vs: string };
  weak_spot?: { kind: string; headline: string; detail: string | null };
  mission?: { title: string; detail: string };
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
