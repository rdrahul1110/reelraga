import { createLocalStore, getSessionId } from "./local";
import { supabase } from "./supabase";
import type { ReelParts, ScriptBeat, ScriptLine, WrittenScript } from "./api";
import type { ShotBoard } from "./shotList";

/*
 * The script: about YOU. Four steps (thought, twist, first line, script) that work the same with or without a Reel.
 * It only reads the "What you can take" card of a Reel and never writes to it, so nothing is typed or stored twice.
 */
/** "other" = a kind of Reel we don't study yet (poetry, food...): the same steps, with the kind kept in "about". */
export type FlowNiche = "fitness" | "fashion" | "grwm" | "singing" | "guitar" | "other";
export const FLOW_NICHES: readonly FlowNiche[] = ["fitness", "fashion", "grwm", "singing", "guitar", "other"];
export const isMusic = (n: FlowNiche) => n === "singing" || n === "guitar";

export interface Twist { think: string; found: string; like_reel?: boolean }
export interface FirstLine { text: string; fill?: boolean; shape_id: string; shape: string; handle: string; video_id: string; views: number | null; from_reel?: boolean }
export interface Question { q: string; example: string; a: string; kind?: "moment" | "feeling" | "opinion" | "own" | undefined }
export interface Flow {
  step: 0 | 1 | 2 | 3;
  niche: FlowNiche;
  about?: string | undefined;
  /** The Reel it started from; empty when it started from their own thought. */
  video_id?: string | undefined;
  handle?: string | undefined;
  /** What we suggested from their own best Reels, shown above the thought. */
  tip?: string | undefined;
  /** Where the tip came from: "From your own best Reels", "An idea from @name's Reel". */
  tip_from?: string | undefined;
  thought: string;
  extra: string;
  talk: boolean;
  /** One follow-up question is asked at most once, when the thought is vague. */
  asked?: boolean | undefined;
  /** Three questions about their story, from three sides. They answer any one, or add a detail of their own ("own"). */
  questions?: Question[] | undefined;
  /** Questions they already saw, so "Show other questions" never repeats one. */
  asked_before?: string[] | undefined;
  twists: Twist[];
  twist: Twist | null;
  lines: FirstLine[];
  seen: string[];
  line: { text: string; shape_id?: string; mine: boolean } | null;
  script?: WrittenScript | undefined;
  /** The version before the last Shorter / Longer, for Undo. */
  before?: WrittenScript | undefined;
  longer_question?: string | undefined;
  board?: ShotBoard | undefined;
  boardFor?: string | undefined;
  saved?: boolean | undefined;
  /** What each step was made from. If that is unchanged, going forward again costs nothing. */
  basis?: { twists?: string | undefined; lines?: string | undefined; script?: string | undefined } | undefined;
  at: string;
}
export const flowsStore = createLocalStore<Record<string, Flow>>("rr_script_flows", {});
export const freshFlow = (niche: FlowNiche, over: Partial<Flow> = {}): Flow => ({ step: 0, niche, thought: "", extra: "", talk: niche === "fitness" || niche === "other", twists: [], twist: null, lines: [], seen: [], line: null, at: new Date().toISOString(), ...over });
/* ---------- Drafts: each one has its own key, so starting another never touches it ---------- */
/** They typed something, or it is already a script. An idea that was only opened isn't a draft yet. */
export const isStarted = (f: Flow) => Boolean(f.script || f.thought.trim() || f.extra.trim());
export const flowTitle = (f: Flow) => f.script?.title || f.thought.trim() || f.extra.trim() || f.tip || "Your script";
const ownKey = (m: Record<string, Flow>) => {
  let n = Date.now();
  while (m[`own-${n}`]) n += 1;
  return `own-${n}`;
};
/** The key of a draft with no Reel behind it. The same idea opens the draft it already has; anything else starts a new one. */
export function openDraft(niche: FlowNiche, over: Pick<Partial<Flow>, "about" | "tip" | "tip_from"> = {}): string {
  keepOldDrafts();
  const m = flowsStore.get();
  const same = (f: Flow) => f.niche === niche && f.about === over.about && f.tip === over.tip && !f.script;
  const own = Object.entries(m).filter(([k]) => /^own-\d+$/.test(k));
  const kept = own.find(([, f]) => same(f) && (over.tip ? true : !isStarted(f)))?.[0];
  const key = kept ?? ownKey(m);
  // ones that were opened and left empty make room
  const empty = new Set(own.filter(([k, f]) => k !== key && !isStarted(f)).map(([k]) => k));
  flowsStore.set({ ...Object.fromEntries(Object.entries(m).filter(([k]) => !empty.has(k))), [key]: m[key] ?? freshFlow(niche, over) });
  return key;
}
/** Drafts used to share two places, "new" and "new-other". Whatever is in there gets a key of its own. */
export function keepOldDrafts(): void {
  const { new: a, "new-other": b, ...rest } = flowsStore.get();
  if (!a && !b) return;
  for (const f of [a, b]) if (f && isStarted(f)) rest[ownKey(rest)] = f;
  flowsStore.set(rest);
}

const twistsKey = (f: Flow) => [f.thought.trim(), f.extra.trim(), ...(f.questions ?? []).map((x) => x.a.trim())].join("|");
const linesKey = (f: Flow) => [twistsKey(f), f.talk, f.twist?.think, f.twist?.found].join("|");
export const basisOf = (f: Flow) => ({ twists: twistsKey(f), lines: linesKey(f), script: [linesKey(f), f.line?.text].join("|") });

export interface ScriptStart { found: boolean; video_id?: string; handle?: string; thumb?: string | null; followers?: number | null; views?: number | null; niche?: string | null; talking?: boolean; parts?: ReelParts | null }
export async function getScriptStart(id: string): Promise<ScriptStart> {
  const { data, error } = await supabase.rpc("get_script_start", { p_video_id: id });
  if (error) throw error;
  return data as ScriptStart;
}

/** What each niche is asked. The question is about their own day, never about the Reel. */
export const ASK: Record<FlowNiche, { title: string; placeholder: string; extra?: { label: string; placeholder: string }; think: string; found: string }> = {
  fitness: { title: "What's on your mind?", placeholder: "e.g. I missed two weeks of gym and was scared to go back", think: "People think", found: "You found" },
  fashion: { title: "What's on your mind?", placeholder: "e.g. I wear the same white shirt to office and to parties", extra: { label: "Which clothes will you use?", placeholder: "e.g. white shirt, blue jeans, brown belt" }, think: "People think", found: "You found" },
  grwm: { title: "What's on your mind?", placeholder: "e.g. My cousin's haldi, and I have 20 minutes to get ready", extra: { label: "Where are you going?", placeholder: "e.g. my cousin's haldi" }, think: "People think", found: "You found" },
  other: { title: "What's on your mind?", placeholder: "e.g. I still have the last voice note my best friend sent me", think: "People think", found: "You found" },
  singing: { title: "Why this song?", placeholder: "e.g. My dad used to sing it in the car", extra: { label: "Which song?", placeholder: "e.g. Kabira" }, think: "Most covers", found: "Your version" },
  guitar: { title: "Why this song?", placeholder: "e.g. It's the first song I learnt on guitar", extra: { label: "Which song?", placeholder: "e.g. Kabira" }, think: "Most covers", found: "Your version" },
};

/** A question about the person's own life, made from the Reel's idea. No AI. */
export function hintFrom(parts: ReelParts | null | undefined): string | null {
  const idea = parts?.idea;
  if (!idea || parts?.niche === "music") return null;
  if (idea.think) return `Did you ever think “${idea.think.replace(/\.$/, "")}”? What happened after that?`;
  return parts?.niche === "fitness" ? `When did you last feel this: “${idea.says.replace(/\.$/, "")}”?` : `This Reel's idea: “${idea.short.replace(/\.$/, "")}”. What would that be for you?`;
}

/** Blanks like [your goal] still waiting to be filled in. */
export const hasBlank = (t: string) => /\[[^\]]*\]/.test(t);

/* ---------- Timing: counted from the words, the same way the server does it ---------- */
export const WPS = 2.5;
const nWords = (t: string) => t.split(/\s+/).filter(Boolean).length;
const talks = (s: WrittenScript) => s.beats.some((b) => b.lines.length > 0);
export function retime(script: WrittenScript): WrittenScript {
  if (!talks(script)) return script;
  let at = 0;
  const beats = script.beats.map((b) => {
    const secs = b.lines.length ? Math.max(1.5, b.lines.reduce((n, l) => n + nWords(l.text) / WPS + (l.pause_after || 0), 0) + 0.3) : b.t1 - b.t0;
    const t0 = Math.round(at);
    at += secs;
    return { ...b, t0, t1: Math.max(t0 + 1, Math.round(at)) };
  });
  return { ...script, beats };
}
/** Changes one sentence by hand. It is marked as theirs, so Shorter / Longer keeps it word for word. An empty one is removed (never the first line). */
export function editLine(script: WrittenScript, beat: number, line: number, text: string): WrittenScript {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t && beat === 0 && line === 0) return script;
  const beats = script.beats
    .map((b, i): ScriptBeat => (i !== beat ? b : { ...b, lines: b.lines.flatMap((l, j): ScriptLine[] => (j !== line ? [l] : t ? [{ ...l, text: t, stress: [], mine: true }] : [])) }))
    .filter((b, i) => i !== beat || b.lines.length > 0 || b.on_screen);
  return retime({ ...script, beats });
}
export const editText = (script: WrittenScript, beat: number, text: string): WrittenScript => ({
  ...script,
  beats: script.beats.map((b, i) => (i === beat ? { ...b, on_screen: text.replace(/\s+/g, " ").trim() } : b)),
});
export const totalSecs = (s: WrittenScript) => s.beats.at(-1)?.t1 ?? 0;

export function scriptText(s: WrittenScript): string {
  const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
  return [s.title, "", ...s.beats.flatMap((b) => [`${clock(b.t0)} ${b.name}`, ...b.lines.map((l) => `  Say: ${l.text}`), b.on_screen ? `  Text: ${b.on_screen}` : "", ...b.film.map((f) => `  Film: ${f}`)].filter(Boolean)), ...(s.caption ? ["", `Caption: ${s.caption}`] : [])].join("\n");
}

/* ---------- The AI, always on the server ---------- */
type Lang = { language: string; voice?: string | undefined };
interface Fail { error?: string; message?: string; resting_until?: string }
const bodyOf = (f: Flow, mode: string, lang: Lang, more: Record<string, unknown> = {}) => ({ mode, session_id: getSessionId(), video_id: f.video_id ?? "", niche: f.niche, about: f.about ?? "", thought: f.thought, extra: f.extra, talk: f.talk, asked: f.asked === true, answers: (f.questions ?? []).filter((x) => x.a.trim()).map((x) => ({ q: x.q, a: x.a.trim() })), twist: f.twist, language: lang.language, voice: lang.voice ?? "", ...more });
async function call<T>(f: Flow, mode: string, lang: Lang, more: Record<string, unknown> = {}): Promise<T & Fail> {
  const { data, error } = await supabase.functions.invoke("script-flow", { body: bodyOf(f, mode, lang, more) });
  if (!error) return data as T & Fail;
  try {
    const ctx = (error as { context?: Response }).context;
    if (ctx) return (await ctx.json()) as T & Fail;
  } catch {
    /* fall through */
  }
  return { error: "ai", message: "Couldn't reach the AI. Check your connection and try again." } as T & Fail;
}
export const askQuestions = (f: Flow, l: Lang, avoid: string[] = []) => call<{ questions?: Omit<Question, "a">[] }>(f, "ask", l, { three: true, avoid, ...(avoid.length ? { answers: [] } : {}) });
export const askTwists = (f: Flow, l: Lang) => call<{ question?: string; example?: string; twists?: Twist[] }>(f, "twists", l);
export const askLines = (f: Flow, l: Lang, saved: string[]) => call<{ lines?: FirstLine[] }>(f, "lines", l, { seen: f.seen, saved });
/** The server stops the fact check after 20 seconds. This is the same promise on our side, in case the connection hangs. */
const CHECK_MS = 25_000;
/** Repairs only the sentences that say something the person never told us. Whatever goes wrong here, they get the script as it was written. */
async function checkFacts(f: Flow, l: Lang, script: WrittenScript): Promise<WrittenScript> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<null>((done) => { timer = setTimeout(() => done(null), CHECK_MS); });
    const r = await Promise.race([supabase.functions.invoke<{ script?: WrittenScript }>("script-check", { body: bodyOf(f, "write", l, { script }) }), late]);
    const fixed = r && !r.error ? r.data?.script : undefined;
    if (!fixed?.beats?.length) return script;
    const { caption: _was, ...rest } = script;
    return retime({ ...rest, beats: fixed.beats, ...(fixed.caption ? { caption: fixed.caption } : {}) });
  } catch {
    return script;
  } finally {
    clearTimeout(timer);
  }
}
export async function askScript(f: Flow, l: Lang) {
  const r = await call<{ script?: WrittenScript; longer_question?: string; left?: number }>(f, "write", l, { line: f.line?.text, line_mine: f.line?.mine === true });
  return r.script ? { ...r, script: await checkFacts(f, l, r.script) } : r;
}
export const askResize = (f: Flow, l: Lang, target: "short" | "long", more: string) => call<{ script?: WrittenScript; longer_question?: string }>(f, "resize", l, { target, more, script: f.script, line: f.line?.text });

/** Plain words for anything that went wrong. Times are shown in the person's own clock. */
export function failText(r: Fail): string {
  if (r.error === "resting") {
    const at = r.resting_until ? new Date(r.resting_until).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : null;
    return `Our free AI is taking a break${at ? ` until ${at}` : ""}. What you wrote is saved here.`;
  }
  return r.message ?? "Something went wrong. Try again.";
}

/* ---------- Saving: on this phone at once, and in our database for a later Google login ---------- */
export async function saveFlow(key: string, f: Flow): Promise<boolean> {
  if (!f.script) return false;
  const { error } = await supabase.rpc("save_script", { p_session_id: getSessionId(), p_key: key, p_video_id: f.video_id ?? null, p_niche: f.niche, p_data: { thought: f.thought, twist: f.twist, line: f.line?.text ?? null, shape_id: f.line?.shape_id ?? null, script: f.script } });
  return !error;
}
/** Deletes a script or draft. Call the returned function to bring it back as it was. */
export function removeFlow(key: string): () => Promise<void> {
  const was = flowsStore.get()[key];
  const putBack = (f: Flow) => flowsStore.update((m) => (m[key] ? m : { ...m, [key]: f }));
  flowsStore.update((m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== key)));
  // a draft with no script was never in our database
  const gone = was?.script
    ? Promise.resolve(supabase.rpc("delete_script", { p_session_id: getSessionId(), p_key: key })).then(({ error }) => !error, () => false)
    : Promise.resolve(true);
  void gone.then((ok) => { if (!ok && was) putBack(was); });
  return async () => {
    if (!was) return;
    putBack(was);
    // Save it again only after the delete has finished, or the delete could win.
    if (!(await gone) || !was.saved) return;
    if (!(await saveFlow(key, was).catch(() => false))) flowsStore.update((m) => (m[key] ? { ...m, [key]: { ...m[key], saved: false } } : m));
  };
}
