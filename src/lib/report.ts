import { queryOptions } from "@tanstack/react-query";
import { fmtCount } from "./format";
import { createLocalStore, getSessionId } from "./local";
import { supabase } from "./supabase";

/*
 * The report on /picks (and on the test page /report): their best and usual Reels, how views are going, and 3 Reels to film next.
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
/** What is already counted while their Reels are still being watched. `covers`: the pictures can be asked for now. */
export interface EarlyFacts {
  total: number;
  usual: number;
  views: number;
  /** null when this account is read the slower way, which has no comment counts. */
  comments: number | null;
  weeks: number;
  weekday: { day: number; n: number } | null;
  talked: { n: number; times: number } | null;
  covers: boolean;
}
export interface LoadingCover { n: number; views: number; times: number; kind: "best" | "usual" | "other"; img: string }
export type CreatorReport =
  /** `numbers`: counted from the public page within seconds, before any Reel is watched. Reels have no names yet. */
  | { ok: true; state: "reading"; early?: EarlyFacts; numbers?: ReportNumbers }
  | { ok: true; state: "thinking" | "done" | "no_cards"; reason?: string; numbers: ReportNumbers; cards?: FilmCard[] }
  | { ok: false; reason: string };

/** Why there is no report, or no ideas in it. */
const PROBLEM: Record<string, string> = {
  code: "This test page needs the full link with its code.",
  full: "That's all the new accounts we can read today. Accounts you already opened still work.",
  few_reels: "This account needs at least 6 Reels that are more than 2 days old.",
  cant_read: "We can't read this account. It may be private, or spelled differently.",
  no_reels: "We couldn't find any Reels on this account.",
  bad_handle: "That doesn't look like an Instagram handle. Try it without spaces.",
  daily_limit: "You can look up 3 accounts a day. Accounts you already opened still work.",
  limit: "We've used up today's ideas. New ones start at 1:30 PM India time.",
  none_good: "None of the ideas were good enough to show, so we left them out.",
  busy: "The AI is busy right now.",
  error: "We couldn't reach the server just now.",
};
export const reportProblem = (r: string | undefined) => PROBLEM[r ?? ""] ?? PROBLEM["error"]!;
/** The test page opens only with the code from the link. Kept on this device, so it's typed once. */
export const reportCodeStore = createLocalStore<string | null>("rr_report_code", null);

/** Reels are being watched or ideas written: the page asks again. */
export const waiting = (r: CreatorReport | undefined) => Boolean(r?.ok && (r.state === "reading" || r.state === "thinking"));
/** Runs next to the database (Mumbai), wherever the visitor is: every answer took almost 4 seconds from the US and under 1 from there. */
const FUNCTION = "creator-report?forceFunctionRegion=ap-south-1";
const ask = async (handle: string, code: string, again = false): Promise<CreatorReport> => {
  const { data, error } = await supabase.functions.invoke(FUNCTION, { body: { handle, code, again, session_id: getSessionId() } });
  return error || !data ? { ok: false, reason: "error" } : (data as CreatorReport);
};
export const creatorReportQuery = (handle: string, code: string) =>
  queryOptions({
    queryKey: ["creator-report", handle, code],
    queryFn: () => ask(handle, code),
    // the numbers come within seconds, so ask a little more often until they are there
    refetchInterval: (q) => { const r = q.state.data; return waiting(r) ? (r?.ok && r.numbers ? 2000 : 1000) : false; },
    refetchIntervalInBackground: true,
    staleTime: (q) => (q.state.data?.ok && q.state.data.state === "done" ? 60 * 60 * 1000 : 0),
    refetchOnWindowFocus: false,
    retry: false,
  });
export const askReportAgain = (handle: string, code: string) => ask(handle, code, true);

/** The covers of the Reels being watched right now. Asked once: together they are about half a megabyte. */
export const reportCoversQuery = (handle: string, code: string) =>
  queryOptions({
    queryKey: ["creator-report-covers", handle, code],
    queryFn: async (): Promise<LoadingCover[]> => {
      const { data } = await supabase.functions.invoke(FUNCTION, { body: { handle, code, covers: true } });
      return (data as { covers?: LoadingCover[] } | null)?.covers ?? [];
    },
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: false,
  });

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

/* ---------- "Film this next": one recommended idea, the others folded ---------- */
/** Cards that can be shown: only ideas with a first line, only cards with such an idea. The order stays as it came. */
export function filmCards(cards: FilmCard[] | null | undefined): FilmCard[] {
  if (!Array.isArray(cards)) return [];
  return cards
    .map((c) => ({ ...c, ideas: Array.isArray(c?.ideas) ? c.ideas.filter((i) => typeof i?.line === "string" && i.line.trim() !== "") : [] }))
    .filter((c) => c.ideas.length > 0);
}
/** The recommended card is "Repeat your best idea" when there is one, else the first. Nothing is ranked again. */
export function recommendedFirst(cards: FilmCard[] | null | undefined): { main: FilmCard | null; others: FilmCard[] } {
  const valid = filmCards(cards), main = valid.find((c) => c.kind === "repeat") ?? valid[0] ?? null;
  return { main, others: valid.filter((c) => c !== main) };
}
const realViews = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
/** "3.5× your usual views". null without real views and a usual number above zero. Below usual is said plainly. */
export function vsUsual(views: number | null | undefined, usual: number | null | undefined): string | null {
  if (!realViews(views) || !realViews(usual) || usual <= 0) return null;
  const x = views / usual;
  if (!Number.isFinite(x)) return null;
  return x >= 1.05 ? `${timesText(x)}× your usual views` : x >= 0.95 ? "About your usual views" : "Below your usual views";
}
export interface EvidenceRow { name: string | null; views: number; link: string | null; times: string | null }
/**
 * The Reels behind an idea. With a link: only the Reels the report names for this idea (its own Reel, then the moments its steps copy), each once.
 * Without any: the card's view numbers as text. A view number is never turned into a link or a cover.
 */
export function ideaEvidence(c: FilmCard, i: FilmIdea, usual: number): EvidenceRow[] {
  const rows: EvidenceRow[] = [];
  for (const r of [i.reel, ...(i.like ?? []).map((l) => l.reel)]) {
    if (!r || typeof r.link !== "string" || !/^https?:\/\//i.test(r.link) || !realViews(r.views) || rows.some((x) => x.link === r.link)) continue;
    rows.push({ name: reelName(r), views: r.views, link: r.link, times: vsUsual(r.views, usual) });
  }
  if (rows.length) return rows;
  return (c.proof ?? []).filter(realViews).map((v) => ({ name: null, views: v, link: null, times: vsUsual(v, usual) }));
}
/** Their best Reel's cover, only when that Reel is one of the linked ones behind the idea (the same link, letter for letter). */
export function evidenceCover(best: { link: string; thumb: string | null } | null | undefined, rows: EvidenceRow[]): { src: string; row: EvidenceRow } | null {
  if (!best?.thumb || !best.link) return null;
  const row = rows.find((r) => r.link !== null && r.link === best.link);
  return row ? { src: best.thumb, row } : null;
}
/** "3 filming steps": the steps of "How to film it", counted. Not a number of shots. */
export const stepsTag = (i: FilmIdea): string | null => {
  const n = Array.isArray(i.film) ? i.film.filter((s) => typeof s === "string" && s.trim() !== "").length : 0;
  return n ? `${n} filming step${n === 1 ? "" : "s"}` : null;
};

/* ---------- The loading screen: one fact about this creator at a time, on one of their own covers ---------- */
export interface LoadingMe { handle: string; followers: number | null; usual_views: number | null; best_views: number | null; best?: { views: number; thumb: string | null } | null }
export interface LoadingSlide { id: string; label: string; big: string; small: string; img: string | null }
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
/** Seats at Wankhede Stadium, Mumbai: https://en.wikipedia.org/wiki/Wankhede_Stadium */
const STADIUM = 33108;
const timesText = (x: number) => (x < 10 ? Number(x.toFixed(1)) : Math.round(x)).toLocaleString("en-US");

/** Only counted numbers, and only those worth telling. The list grows while the Reels are being read; ids stay the same. */
export function loadingSlides(me: LoadingMe, early: EarlyFacts | undefined, covers: LoadingCover[]): LoadingSlide[] {
  const usual = early?.usual ?? me.usual_views, best = me.best_views ?? me.best?.views ?? null, thumb = me.best?.thumb ?? null;
  const bests = covers.filter((c) => c.kind === "best"), usuals = covers.filter((c) => c.kind === "usual"), talked = covers.find((c) => c.n === early?.talked?.n);
  const own = covers.filter((c) => c !== bests[0]).map((c) => c.img);
  const slides: LoadingSlide[] = [];
  const add = (id: string, label: string, big: string, small: string, img: string | null | undefined) => slides.push({ id, label, big, small, img: img ?? null });
  // facts about the whole account go on any of their covers, each time another one
  const any = () => (own.length ? own[slides.length % own.length] : thumb);

  if (best && usual && best >= usual * 1.5) add("best", "Your best Reel", `${fmtCount(best)} views`, `That's ${timesText(best / usual)}× your usual. We're finding out why.`, thumb ?? bests[0]?.img);
  if (usual) add("usual", "A usual Reel of yours", `About ${roundViews(usual)} views`, "This is the number your next Reel has to beat.", usuals[0]?.img ?? any());
  if (best && me.followers && best >= me.followers * 2) add("followers", "Beyond your followers", `${timesText(best / me.followers)} views for every follower`, `Your best Reel went far past your ${fmtCount(me.followers)} followers.`, any());
  if (early) {
    if (early.views >= STADIUM * 2) add("stadium", `Your last ${early.total} Reels`, `${fmtCount(early.views)} views in all`, `Wankhede Stadium has about 33,000 seats. That's enough views to fill it ${Math.floor(early.views / STADIUM).toLocaleString("en-US")} times.`, any());
    else add("total", `Your last ${early.total} Reels`, `${fmtCount(early.views)} views in all`, "Every one of them tells us what your viewers like.", any());
    if (early.talked) add("talked", "The one people talk about", `${early.talked.times}× your usual comments`, "For the same number of views. People had something to say about this Reel.", talked?.img ?? any());
    if (early.weekday) add("weekday", "Your favourite day", `You post most on ${WEEKDAYS[early.weekday.day]}`, `${early.weekday.n} of your last ${early.total} Reels went up on that day.`, any());
    if (bests[1] && bests[1].times >= 1.3) add("second", "Your second best", `${fmtCount(bests[1].views)} views`, "We're checking if it shares an idea with your best one.", bests[1].img);
    if (early.weeks >= 2) add("rhythm", "Your rhythm", `${early.total} Reels in ${early.weeks} weeks`, early.total >= early.weeks ? "That's at least one a week. Nice and steady." : "Each one gives us something to learn from.", any());
    if (early.comments != null && early.comments >= 20) add("comments", "People wrote back", `${fmtCount(early.comments)} comments`, `On your last ${early.total} Reels.`, any());
  }
  // how we work: fills the wait on accounts where Instagram answers slowly
  add("fair", "How we judge a Reel", "Only against your own", "We compare it with your usual views, never with bigger creators.", any());
  add("young", "What we leave out", "Reels under 2 days old", "They're still collecting views, so it's too early to judge them.", any());
  return slides;
}
/** The next one they haven't seen, also when new facts arrive late. When all were shown: the one shown longest ago. */
export function nextSlide(slides: LoadingSlide[], shown: string[]): string[] {
  const others = slides.filter((s) => s.id !== shown.at(-1));
  const next = others.sort((a, b) => shown.lastIndexOf(a.id) - shown.lastIndexOf(b.id))[0]; // never shown = -1, so first
  return next ? [...shown, next.id] : shown;
}
/** Which of the 3 steps is running now, for the bar on top. */
export const waitStep = (r: Extract<CreatorReport, { ok: true }>): 0 | 1 | 2 => (r.state === "reading" ? (r.early?.covers ? 1 : 0) : 2);
/** The last half minute: the page is already there, so this is one small line. Each of these really happens. */
export const thinkingLines = (n: ReportNumbers): string[] => [
  n.best[0] ? `Finding what made your ${fmtCount(n.best[0].views)}-view Reel work` : "Finding what made your best Reel work",
  "Checking if your other best Reels share that idea",
  "Writing 4 first lines for each of the 3 Reels",
  "Throwing out lines that sound generic",
  "Picking moments from your own Reels to film again",
];
