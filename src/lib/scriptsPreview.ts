/**
 * PREVIEW ONLY — sample data for the "Scripts that broke out" feature.
 *
 * The Reels, follower counts, views and beat timings below are real (copied from Riyaz's database on 20 Dec 2026),
 * but they are frozen here so the flow can be tested before the backend exists. The script writer is a simple
 * template, not AI. When the real backend ships, this file is deleted and the screen reads from RPCs instead.
 */
import { createLocalStore } from "@/lib/local";

export type ScriptMode = "spoken" | "text";
export type ScriptLang = "english" | "hinglish";
export type ScriptLength = 15 | 30 | 60;
export type BeatKind = "hook" | "stakes" | "point" | "twist" | "cta";

export interface Beat {
  kind: BeatKind;
  start: number;
  end: number;
  /** What the beat does, in plain words (never the original creator's script). */
  does: string;
  shot: string;
}

export interface PreviewReel {
  id: string;
  handle: string;
  link: string;
  followers: number;
  views: number;
  durationSec: number;
  mode: ScriptMode;
  format: string;
  /** The opening line, under 15 words — the only words we show from the original. */
  excerpt: string;
  /** Spoken words per second (null for text-on-screen Reels). */
  pace: number | null;
  pattern: string;
  why: string[];
  matchReasons: string[];
  beats: Beat[];
}

export const PREVIEW_REELS: PreviewReel[] = [
  {
    id: "4052670599641440306",
    handle: "endureit.llc",
    link: "https://www.instagram.com/reel/Dg9-nA7TCAy/",
    followers: 17326,
    views: 737155,
    durationSec: 18,
    mode: "spoken",
    format: "Voiceover over gym B-roll",
    excerpt: "Find a way to win.",
    pace: 2.7,
    pattern: "One command, repeated as the ending",
    why: [
      "Opens with a 5-word command — no intro, no face, no context needed",
      "Two 'You want X → then win' lines make the viewer picture their own goal",
      "Tough-love turn in the middle, then the opening line comes back as the close",
      "One continuous black-and-white gym shot: easy to film, the words do the work",
    ],
    matchReasons: ["Voiceover over B-roll", "About proving people wrong"],
    beats: [
      { kind: "hook", start: 0, end: 2.5, does: "A short command that is also the title", shot: "Wide shot of a home/garage gym, training" },
      { kind: "stakes", start: 2.5, end: 5, does: "'You want [goal]? Then [command]'", shot: "Same wide shot, mid-set" },
      { kind: "point", start: 5, end: 9, does: "A bigger goal, same 'then [command]' shape", shot: "Same shot, heavier set" },
      { kind: "twist", start: 9, end: 15.5, does: "Tough love: excuses don't count until you deliver", shot: "Same shot, final reps" },
      { kind: "cta", start: 15.5, end: 17.5, does: "Repeat the opening command", shot: "Same shot, rack the weight" },
    ],
  },
  {
    id: "4053254800779961551",
    handle: "tarunliftsss",
    link: "https://www.instagram.com/reel/DhADcQoouTP/",
    followers: 110428,
    views: 1057540,
    durationSec: 9,
    mode: "text",
    format: "Text over gym B-roll",
    excerpt: "2027 is coming. Are you ready?",
    pace: null,
    pattern: "Timely question + silent montage",
    why: [
      "Rides a moment everyone is thinking about (the new year)",
      "The question puts the viewer on the spot in the first 3 seconds",
      "Only 9 seconds — people rewatch, which pushes it further",
      "No talking: one text card and a moody training montage",
    ],
    matchReasons: ["Text over B-roll", "New-year motivation"],
    beats: [
      { kind: "hook", start: 0, end: 3, does: "A timely statement + a direct question", shot: "Sitting in a dark gym, hood up" },
      { kind: "point", start: 3, end: 9, does: "Keep the same text; let the montage answer the question", shot: "Fast montage of heavy lifts" },
    ],
  },
  {
    id: "4054601174106854587",
    handle: "sourabhh.jain",
    link: "https://www.instagram.com/reel/DhE1kkghVS7/",
    followers: 5602,
    views: 18689,
    durationSec: 17,
    mode: "text",
    format: "Text over gym B-roll",
    excerpt: "But that trauma made you strong right?",
    pace: null,
    pattern: "What people assume → the honest truth",
    why: [
      "Card 1 says what people usually say about pain",
      "Card 2 flips it with a vulnerable, honest answer — that's what gets shared",
      "Calm, everyday gym footage keeps the focus on the words",
      "A small account — proof this works before you have an audience",
    ],
    matchReasons: ["Your size", "Text over B-roll", "About insecurity and pain"],
    beats: [
      { kind: "hook", start: 0, end: 5, does: "The thing people assume about your struggle, as a question", shot: "Sitting in the gym lounge, opening a shaker" },
      { kind: "twist", start: 5, end: 16, does: "Your honest answer — what you actually wanted", shot: "Incline dumbbell press, slow and steady" },
    ],
  },
];

/** Views ÷ followers, e.g. 42.5 for 737K views on 17.3K followers. */
export const reachOf = (r: Pick<PreviewReel, "views" | "followers">) => r.views / r.followers;

export const BEAT_LABEL: Record<BeatKind, string> = { hook: "Hook", stakes: "Stakes", point: "Point", twist: "Twist", cta: "Close" };

/* ---------- device stores ---------- */

export interface StoryBank {
  journey: string;
  beliefs: string;
  struggle: string;
}
export const storyBankStore = createLocalStore<StoryBank | null>("rr_story_bank", null);

export const SCRIPTS_PER_DAY = 3;
export const scriptUsesStore = createLocalStore<{ day: string; used: number }>("rr_script_uses", { day: "", used: 0 });
export const todayKey = (d = new Date()) => d.toISOString().slice(0, 10);
export function scriptsLeft(uses: { day: string; used: number }, today = todayKey()): number {
  return uses.day === today ? Math.max(0, SCRIPTS_PER_DAY - uses.used) : SCRIPTS_PER_DAY;
}

/* ---------- the sample script writer (template, not AI) ---------- */

export const WORDS_PER_SEC = 2.5;
export const targetWords = (len: ScriptLength) => Math.round(len * WORDS_PER_SEC);

export interface ScriptLine {
  kind: BeatKind;
  start: number;
  end: number;
  say: string;
  screen: string;
  broll: string;
}
export interface Script {
  lines: ScriptLine[];
  hooks: string[];
  caption: string;
  brollList: string[];
  words: number;
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const firstOf = (s: string, fallback: string) =>
  s
    .split(/[\n,.;]+/)
    .map((x) => x.trim())
    .filter(Boolean)[0] ?? fallback;
const listOf = (s: string) =>
  s
    .split(/[\n,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
const countWords = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Beat plan for a length: which beats, in what order, and how long each runs. */
export function beatPlan(len: ScriptLength): { kind: BeatKind; share: number }[] {
  if (len === 15) return [{ kind: "hook", share: 0.2 }, { kind: "point", share: 0.55 }, { kind: "cta", share: 0.25 }];
  if (len === 30)
    return [{ kind: "hook", share: 0.1 }, { kind: "stakes", share: 0.2 }, { kind: "point", share: 0.25 }, { kind: "point", share: 0.25 }, { kind: "cta", share: 0.2 }];
  return [
    { kind: "hook", share: 0.07 },
    { kind: "stakes", share: 0.13 },
    { kind: "point", share: 0.18 },
    { kind: "point", share: 0.18 },
    { kind: "point", share: 0.18 },
    { kind: "twist", share: 0.14 },
    { kind: "cta", share: 0.12 },
  ];
}

export function buildScript(reel: PreviewReel, story: StoryBank, len: ScriptLength, lang: ScriptLang, mode: ScriptMode): Script {
  const journey = firstOf(story.journey, "[where you started]");
  const struggle = firstOf(story.struggle, "[the struggle you beat]");
  const beliefs = listOf(story.beliefs);
  const belief = (i: number) => beliefs[i] ?? "[one belief you live by]";
  const hi = lang === "hinglish";

  const say: Record<BeatKind, (i: number) => string> = {
    hook: () => (hi ? `Sach bataun? Main ${journey} tha.` : `Truth? I was ${journey}.`),
    stakes: () =>
      hi
        ? `Aur sabko laga ${struggle} ne mujhe strong bana diya.${len === 60 ? " Kisi ne nahi poocha ki andar kya chal raha tha." : ""}`
        : `Everyone said ${struggle} made me strong.${len === 60 ? " Nobody asked what it felt like on the inside." : ""}`,
    point: (i) =>
      hi
        ? [`Jo cheez mujhe bachaati rahi: ${belief(i)}.`, `Roz, chhote steps mein.`, `Isliye nahi ki aasaan tha, balki purane mujhe iski zaroorat thi.`].slice(0, len === 15 ? 1 : len === 30 ? 2 : 3).join(" ")
        : [`What actually saved me: ${belief(i)}.`, `Every day, in small steps.`, `Not because it was easy, but because the old me needed it.`].slice(0, len === 15 ? 1 : len === 30 ? 2 : 3).join(" "),
    twist: () =>
      hi
        ? `Sach ye hai, strong hona goal kabhi tha hi nahi. Bas mirror mein khud ko dekh ke theek feel karna tha.`
        : `Here's the truth: strength was never the goal. I just wanted to look in the mirror and feel okay.`,
    cta: () => (hi ? `Agar tum bhi wahi ho jahan main tha, ise save kar lo.` : `If you're where I was, save this for the hard days.`),
  };
  const screen: Record<BeatKind, (i: number) => string> = {
    hook: () => (hi ? `Main ${journey} tha.` : `I was ${journey}.`),
    stakes: () => (hi ? `“Pain ne strong banaya na?”` : `“That pain made you strong, right?”`),
    point: (i) => belief(i),
    twist: () => (hi ? `Mujhe strong nahi, accept hona tha.` : `I didn't want strong. I wanted enough.`),
    cta: () => (hi ? `Save karo. Kisi din kaam aayega.` : `Save this for your hard day.`),
  };
  const broll: Record<BeatKind, string> = {
    hook: "Close-up, you looking into the camera (or an old photo of you)",
    stakes: "Slow walk into the gym, back to camera",
    point: "One clean set — a single lift, steady pace",
    twist: "Mirror check, calm face, no flexing",
    cta: "Rack the weight, look back at the camera",
  };

  const plan = beatPlan(len);
  let t = 0;
  let pointIdx = 0;
  const lines: ScriptLine[] = plan.map((p) => {
    const i = p.kind === "point" ? pointIdx++ : 0;
    const start = Math.round(t * 10) / 10;
    t += p.share * len;
    return {
      kind: p.kind,
      start,
      end: Math.round(t * 10) / 10,
      say: mode === "spoken" ? say[p.kind](i) : "",
      screen: screen[p.kind](i),
      broll: broll[p.kind],
    };
  });

  const hooks = hi
    ? [`Main ${journey} tha. Ab nahi.`, `${cap(struggle)}? Haan, mere saath bhi hua.`, `Ye video us ladke ke liye hai jo mirror se darta hai.`]
    : [`I was ${journey}. Not anymore.`, `${cap(struggle)}? Yeah, me too.`, `This is for the guy who avoids the mirror.`];
  const caption = hi
    ? `${journey} se yahan tak. Agar tum abhi wahi ho, ruk jao — ye tumhare liye hai. 🤍\n\n#fitnessjourney #selfgrowth #gymmotivation`
    : `From ${journey} to here. If you're still there, this one's for you. 🤍\n\n#fitnessjourney #selfgrowth #gymmotivation`;

  const words = lines.reduce((n, l) => n + countWords(mode === "spoken" ? l.say : l.screen), 0);
  return { lines, hooks, caption, brollList: [...new Set(lines.map((l) => l.broll))], words };
}

/** Whole script as plain text, for the copy button. */
export function scriptAsText(s: Script, mode: ScriptMode): string {
  const body = s.lines
    .map((l) => `[${l.start}–${l.end}s] ${l.kind.toUpperCase()}\n${mode === "spoken" ? `Say: ${l.say}\n` : ""}Screen: ${l.screen}\nB-roll: ${l.broll}`)
    .join("\n\n");
  return `${body}\n\nCaption:\n${s.caption}`;
}
