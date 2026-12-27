import { queryOptions } from "@tanstack/react-query";
import { fmtCount } from "./format";
import { createLocalStore, getSessionId } from "./local";
import { supabase } from "./supabase";

/*
 * The new report (test page /report): their best and usual Reels, how views are going, and 3 Reels to film next.
 * Counted and written by the edge function creator-report; this file only asks for it and puts the numbers into sentences.
 */
export interface ReportReelRow { name: string; views: number; day: string; link: string }
export interface FilmIdea {
  line: string;
  film: string[];
  /** Steps that do again what really happens in one of their own Reels. Reports saved before 27 Dec 2026 have none. */
  like?: { step: number; at: number; what: string; reel: ReportReelRow }[];
  reel: ReportReelRow | null;
  times_comments: number | null;
  song: { title: string; rank: number; up: boolean } | null;
  source: { title: string; link: string; quote: string } | null;
}
export interface FilmCard { kind: "repeat" | "second" | "upgrade"; proven: boolean | null; proof: number[] | null; hidden: boolean; ideas: FilmIdea[] }
export interface ReportNumbers {
  usual: number;
  total: number;
  best: ReportReelRow[];
  usual_ones: ReportReelRow[];
  lately: { n: number; now: number; before: number; did: number | null } | null;
  shared: { count: number; says: string } | null;
}
export type CreatorReport =
  | { ok: true; state: "reading" }
  | { ok: true; state: "thinking" | "done" | "no_cards"; reason?: string; numbers: ReportNumbers; cards?: FilmCard[] }
  | { ok: false; reason: string };

/** The test page opens only with the code from the link. Kept on this device, so it's typed once. */
export const reportCodeStore = createLocalStore<string | null>("rr_report_code", null);

const waiting = (r: CreatorReport | undefined) => Boolean(r?.ok && (r.state === "reading" || r.state === "thinking"));
const ask = async (handle: string, code: string, again = false): Promise<CreatorReport> => {
  const { data, error } = await supabase.functions.invoke("creator-report", { body: { handle, code, again, session_id: getSessionId() } });
  return error || !data ? { ok: false, reason: "error" } : (data as CreatorReport);
};
export const creatorReportQuery = (handle: string, code: string) =>
  queryOptions({
    queryKey: ["creator-report", handle, code],
    queryFn: () => ask(handle, code),
    refetchInterval: (q) => (waiting(q.state.data) ? 2000 : false),
    refetchIntervalInBackground: true,
    staleTime: (q) => (q.state.data?.ok && q.state.data.state === "done" ? 60 * 60 * 1000 : 0),
    refetchOnWindowFocus: false,
    retry: false,
  });
export const askReportAgain = (handle: string, code: string) => ask(handle, code, true);

/** Real change, or just the usual ups and downs? */
export function viewsTrend(l: { now: number; before: number }): "up" | "down" | "steady" {
  const x = l.before ? l.now / l.before : 1;
  return x >= 1.15 ? "up" : x <= 0.85 ? "down" : "steady";
}
/** 2,285 → 2,300: medians look too exact otherwise. */
export const roundViews = (n: number) => fmtCount(n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : n);
export const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const reelName = (r: ReportReelRow) => r.name || `Your Reel of ${dayLabel(r.day)}`;

export function reportHeadline(n: ReportNumbers): string {
  if (n.shared) return `${n.shared.count} of your best 3 Reels ${n.shared.says}`;
  const times = n.best[0] && n.usual ? n.best[0].views / n.usual : 0;
  return times >= 1.5 ? `Your best Reel got ${times < 10 ? Number(times.toFixed(1)) : Math.round(times)}× your usual views` : `You usually get about ${roundViews(n.usual)} views`;
}
export const cardTag = (c: FilmCard) => (c.kind === "repeat" ? "Repeat your best idea" : c.kind === "upgrade" ? "Make a weaker Reel better" : c.hidden ? "Your hidden winner" : "Your second idea");

/** One short reason, always one of their own Reels with its real number. */
export function cardReason(c: FilmCard, i: FilmIdea, usual: number): string {
  if (c.kind === "repeat" && c.proof?.length) {
    const views = c.proof.map((v) => fmtCount(v));
    if (c.proven && views.length > 1) return `${views.length} of your best Reels use this idea: ${views.slice(0, -1).join(", ")} and ${views.at(-1)} views.`;
    return `Your best Reel uses this idea: ${views[0]} views. Worth another try.`;
  }
  if (!i.reel) return "";
  const name = i.reel.name ? `Your Reel “${i.reel.name}”` : reelName(i.reel);
  if (c.kind === "second") return i.times_comments && i.times_comments > 1 ? `${name} got ${i.times_comments}× your usual comments per view.` : `${name} got ${fmtCount(i.reel.views)} views.`;
  return `${name} got ${i.reel.views < usual * 0.9 ? "only " : ""}${fmtCount(i.reel.views)} views. This one starts with your best idea.`;
}
export const songReason = (s: NonNullable<FilmIdea["song"]>) => `${s.title} is number ${s.rank} on the India chart${s.up ? " and going up" : ""}.`;
/** "Like in your 1.2M-view Reel, at 2 seconds": only for a step that is based on a real moment. */
export function stepLike(i: FilmIdea, step: number): { text: string; link: string } | null {
  const l = i.like?.find((x) => x.step === step);
  return l ? { text: `Like in your ${fmtCount(l.reel.views)}-view Reel, ${l.at < 1 ? "at the start" : `at ${l.at} second${l.at === 1 ? "" : "s"}`}`, link: l.reel.link } : null;
}
/** What the script steps show on top. */
export const scriptTip = (i: FilmIdea) => `Start with: “${i.line}”`;
