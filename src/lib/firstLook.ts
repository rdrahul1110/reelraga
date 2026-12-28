import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { createLocalStore, getSessionId } from "./local";
import { supabase } from "./supabase";
import { flowsStore, freshFlow } from "./scriptFlow";

/*
 * The first look: for people whose kind of Reels we don't study yet. Their own best Reel first, then one thing
 * the creators they like do that they rarely do, then 3 first lines for their next Reel.
 */
type Count = [number, number];
export interface ReportReel { name: string; views: number; day: string; link: string }
/** What their best Reels share that their usual ones don't. Counted on the server; an empty headline means no pattern held. */
export interface LookReport {
  headline: string;
  best: ReportReel[];
  usual: ReportReel[];
  did: { best: Count; usual: Count } | null;
  usual_are?: string;
  lines: { best: string; usual: string; best_way: string; usual_way: string; rewrite: string } | null;
  lately: { n: number; now: number; before: number; did: number | null } | null;
  next: { do: string };
  watched: number;
  total: number;
  skipped: number;
  /** We watched the Reels, but the AI was busy before the comparison was done. Then an empty headline says nothing about them. */
  half?: boolean;
}
export type LookMe =
  | { ok: true; best: { views: number; day: string; link: string; about: string }; usual: number; watched: number; different: string; report?: LookReport | null }
  | { ok: false; reason: string };
export interface LookCreator { handle: string; link: string; views: number; times: number; starts: string; about: string }
/** The idea under a creator's Reel, in our words, and one question that turns it into the reader's own. */
export interface LookIdea { id: string; link: string; handle: string; views: number; idea: string; yours: string }
export interface LookLine { text: string; idea: string }
export type LookThem =
  | { ok: true; creators: LookCreator[]; gap: { do: string; theirs: Count; yours: Count; best: boolean } | null; same: { do: string; theirs: Count; yours: Count } | null; shared: { do: string; theirs: Count } | null; lines: LookLine[]; ideas?: LookIdea[] }
  | { ok: false; reason: string };

/** Kept on this phone, so the result is there when they come back. */
export interface KeptLook { handle: string; names: string; me: LookMe | null; them: LookThem; at: string }
export const keptLookStore = createLocalStore<KeptLook | null>("rr_first_look", null);
const kept = (handle: string, names?: string[]) => {
  const k = keptLookStore.get();
  return k?.handle === handle && (!names || k.names === names.join(",")) ? k : null;
};
/** An answer saved before we compared several Reels: ask again. */
const keptMe = (handle: string) => {
  const me = kept(handle)?.me;
  return me?.ok && (!me.report || me.report.half) ? null : me;
};

/** "code": the test page's code. With it the same work runs on the AI key for tests, never on the visitors' one. */
async function call<T>(body: Record<string, unknown>, code: string): Promise<T | { ok: false; reason: string }> {
  const { data, error } = await supabase.functions.invoke(code ? "first-look-test" : "first-look", { body: { ...body, ...(code ? { code } : {}), session_id: getSessionId() } });
  return error || !data ? { ok: false, reason: "error" } : (data as T);
}
/** A result kept before there were ideas: ask again, nothing is watched twice. */
const keptThem = (handle: string, names: string[]) => {
  const t = kept(handle, names)?.them;
  return t?.ok && !t.ideas ? null : t;
};
const HOUR = 60 * 60 * 1000;
const TRIES = 3;
const notDone = (me: LookMe | undefined) => Boolean(me?.ok && me.report?.half);
export const lookMeQuery = (handle: string, code = "") =>
  queryOptions({ queryKey: ["first-look", "me", handle, code], queryFn: async () => keptMe(handle) ?? (await call<LookMe>({ handle, step: "me" }, code)),
    // The comparison didn't finish: ask twice more by itself, no Reel is watched twice.
    refetchInterval: (q) => (notDone(q.state.data) && q.state.dataUpdateCount < TRIES ? 8000 : false),
    staleTime: HOUR, retry: false });
/** Their own Reels, and whether we are still busy with them (also between two tries). */
export function useLookMe(handle: string, code = "") {
  const q = useQuery(lookMeQuery(handle, code));
  const tries = useQueryClient().getQueryState(lookMeQuery(handle, code).queryKey)?.dataUpdateCount ?? 0;
  return { data: q.data, isFetching: q.isFetching, refetch: q.refetch, busy: q.isFetching || (notDone(q.data) && tries < TRIES) };
}
export const lookThemQuery = (handle: string, names: string[], about: string | null, code = "") =>
  queryOptions({ queryKey: ["first-look", "them", handle, names.join(","), about, code], queryFn: async () => keptThem(handle, names) ?? (await call<LookThem>({ handle, step: "them", names, about, ideas: true }, code)),
    // The AI was busy while writing the ideas: ask twice more, the comparison is already on screen.
    refetchInterval: (q) => (q.state.data?.ok && !q.state.data.ideas?.length && q.state.dataUpdateCount < 3 ? 8000 : false),
    staleTime: HOUR, retry: false });

const isMusic = (about: string | null) => about === "singing" || about === "guitar";
/** The address of the empty script steps: music has its own. */
export const scriptSearch = (about: string | null): { about?: string } => (isMusic(about) ? {} : { about: about ?? "general" });

/** Opens the script steps with "try this next" on top. The thought stays empty: the true detail has to come from them. */
export function startScriptWith(tip: string, about: string, tip_from?: string): { about?: string } {
  const music = isMusic(about);
  flowsStore.update((m) => ({ ...m, ...(music ? { new: freshFlow(about, { tip, tip_from }) } : { "new-other": freshFlow("other", { about, tip, tip_from }) }) }));
  return music ? {} : { about }; // where the script screen finds it
}
