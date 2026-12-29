import { queryOptions } from "@tanstack/react-query";
import { fmtCount, fmtReach } from "./format";
import { getSessionId } from "./local";
import { dayLabel } from "./report";
import { supabase } from "./supabase";

/*
 * The closest competitors, found from their own handle alone (edge function rivals). `code`: the test page's code, "" for visitors.
 * To switch it off for visitors without a new version of the app: config rivals_live = false. The report then asks for a name, as before.
 * Creators we already know come within seconds; new ones are added below them while the search runs.
 */
export interface RivalReel { link: string; views: number; day: string; times: number }
export interface Rival { handle: string; followers: number; usual: number; known: boolean; /** false: the same broad kind, not the same sort of Reel. */ close: boolean; /** What the two share, in a few words. */ why: string | null; top: RivalReel[] }
export type RivalState = "reading" | "known" | "searching" | "checking" | "done" | "failed";
export type RivalJob = { ok: true; id: number; handle: string; state: RivalState; followers: number | null; kind: string | null; reason: string | null; picks: Rival[] } | { ok: false; reason: string };

/** Runs next to the database (Mumbai), wherever the visitor is. */
const FUNCTION = "rivals?forceFunctionRegion=ap-south-1";
async function call<T>(body: Record<string, unknown>): Promise<T | null> {
  const { data, error } = await supabase.functions.invoke(FUNCTION, { body });
  return error || !data ? null : (data as T);
}
export const rivalsRunning = (j: RivalJob | undefined) => Boolean(j?.ok && j.state !== "done" && j.state !== "failed");

/** "saved": only creators we already know, a few seconds and no look-ups. Its reason "more" says there were fewer than 4, so a real search may find others. */
export const rivalsQuery = (handle: string, code: string, saved = false) =>
  queryOptions({
    queryKey: ["rivals", handle, code, saved ? "saved" : "all"],
    queryFn: async ({ client, queryKey }): Promise<RivalJob> => {
      const had = client.getQueryData<RivalJob>(queryKey);
      const next = await call<RivalJob>(had?.ok && rivalsRunning(had) ? { action: "get", code, id: had.id, handle } : { action: "start", code, handle, session_id: getSessionId(), ...(saved ? { saved } : {}) });
      // One lost answer while it runs is not the end: keep what is there and ask again.
      return next ?? (rivalsRunning(had) ? had! : { ok: false, reason: "error" });
    },
    refetchInterval: (q) => (rivalsRunning(q.state.data) ? 1500 : false),
    refetchIntervalInBackground: true,
    staleTime: 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
  });
/** Small pictures of their best Reels, asked for once when the list is final. */
export const rivalCoversQuery = (id: number, code: string, handle: string) =>
  queryOptions({
    queryKey: ["rival-covers", id, code],
    queryFn: async () => (await call<{ covers?: Record<string, string | null> }>({ action: "covers", code, id, handle }))?.covers ?? {},
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });

/** What "Creators like you" shows in the report: the quick look at saved creators first, then the search once they asked for it. */
export type LikeView = { show: "checking" | "list" | "offer" | "searching" | "problem" | "off"; picks: Rival[]; /** Under the list: search for more, or why that isn't possible now. */ more: "offer" | "busy" | null; reason: string | null; id: number };
export function likeView(saved: RivalJob | undefined, all: RivalJob | undefined, asked: boolean): LikeView {
  const had = saved?.ok ? saved.picks : [];
  if (saved && !saved.ok && saved.reason === "off") return { show: "off", picks: [], more: null, reason: null, id: 0 };
  const from = (j: RivalJob | undefined, picks: Rival[]) => ({ picks, id: j?.ok ? j.id : 0 });
  if (asked) {
    if (!all || rivalsRunning(all)) return { show: "searching", ...(all?.ok && all.picks.length ? from(all, all.picks) : from(saved, had)), more: null, reason: null };
    const found = all.ok ? all.picks : [], reason = all.ok ? (all.reason ?? (found.length ? null : "none")) : all.reason;
    // A search that broke off never takes away the creators they already saw.
    if (found.length || had.length) return { show: "list", ...(found.length ? from(all, found) : from(saved, had)), more: reason === "busy" ? "busy" : reason && reason !== "none" ? "offer" : null, reason };
    return { show: "problem", picks: [], more: null, reason, id: 0 };
  }
  if (!saved || rivalsRunning(saved)) return { show: "checking", picks: [], more: null, reason: null, id: 0 };
  if (had.length) return { show: "list", ...from(saved, had), more: saved.ok && saved.reason === "more" ? "offer" : saved.ok && saved.reason === "busy" ? "busy" : null, reason: null };
  const reason = saved.reason;
  // Not enough to go on, or a real search already said so today. Anything else: the search is worth a try.
  if (reason && ["none", "few_reels", "cant_read", "full", "code", "bad_handle"].includes(reason)) return { show: "problem", picks: [], more: null, reason, id: 0 };
  return { show: "offer", picks: [], more: null, reason: null, id: 0 };
}

export const RIVAL_STEPS = ["Reading your Reels", "Checking creators we already know", "Searching for more like you", "Comparing their Reels"] as const;
export const rivalStep = (s: RivalState): number => (s === "reading" ? 0 : s === "known" ? 1 : s === "searching" ? 2 : s === "checking" ? 3 : 4);

const PROBLEM: Record<string, string> = {
  code: "This test page needs the full link with its code.",
  bad_handle: "That doesn't look like an Instagram handle. Try it without spaces.",
  cant_read: "We can't read this account. It may be private, or spelled differently.",
  few_reels: "This account has too few Reels with captions to compare.",
  full: "We've reached our limit for new searches for now. You can still name a creator yourself.",
  busy: "We can only look at a limited number of new creators an hour, and we've reached it. Try again in an hour, or name a creator yourself.",
  none: "We didn't find anyone close enough to you. Name a creator yourself instead.",
};
export const rivalProblem = (r: string | null | undefined) => PROBLEM[r ?? ""] ?? "We couldn't finish the search just now.";

/** The Reel that stands out: only called a hit when it went at least 3 times past that creator's own usual. */
export const HIT = 3;
export function rivalReelLine(r: RivalReel): string {
  return r.times >= HIT ? `${fmtReach(r.times)} their usual, ${dayLabel(r.day)}` : `Their best lately, ${dayLabel(r.day)}`;
}
export const rivalSize = (r: Rival) => `${fmtCount(r.followers)} followers, usually ${fmtCount(r.usual)} views`;
/** Up to 3 names. A fourth takes the place of nobody: they untick one first. */
export const toggleRival = (chosen: string[], h: string): string[] => (chosen.includes(h) ? chosen.filter((x) => x !== h) : chosen.length < 3 ? [...chosen, h] : chosen);
