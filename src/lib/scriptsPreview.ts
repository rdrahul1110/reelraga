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
  /** How this Reel opens, so "Make it mine" copies the shape of the hook, not the words. */
  hookStyle: "command" | "question" | "assumption";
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
    hookStyle: "command",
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
    hookStyle: "question",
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
    hookStyle: "assumption",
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

/* ---------- the creator's story: tapped chips, plus one optional line ---------- */

type Phrase = { label: string; en: string; hi: string };

export const START_CHIPS: Record<string, Phrase> = {
  skinny: { label: "Very skinny", en: "very skinny", hi: "bahut patla" },
  overweight: { label: "Overweight", en: "overweight", hi: "overweight" },
  beginner: { label: "Total beginner", en: "a total beginner", hi: "total beginner" },
  low_conf: { label: "Low confidence", en: "someone who avoided the mirror", hi: "mirror se bachne wala" },
  injury: { label: "Coming back from injury", en: "coming back from an injury", hi: "injury se wapas aa raha" },
  no_time: { label: "Busy job, no time", en: "working 10-hour days with no time", hi: "10 ghante ki job mein, bina time ke" },
};

export const BELIEF_CHIPS: Record<string, Phrase & { cmdEn: string; cmdHi: string }> = {
  discipline: { label: "Discipline > motivation", en: "discipline beats motivation", hi: "discipline motivation se bada hai", cmdEn: "Choose discipline.", cmdHi: "Discipline choose karo." },
  consistency: { label: "Show up > go hard once", en: "showing up beats going hard once", hi: "roz aana, ek din zor lagane se better hai", cmdEn: "Just show up.", cmdHi: "Bas roz aao." },
  sleep: { label: "Sleep is training", en: "sleep is part of training", hi: "neend bhi training hai", cmdEn: "Go to sleep.", cmdHi: "Time pe so jao." },
  eat: { label: "Eat like an adult", en: "eating like an adult, not a dieter", hi: "dieting nahi, samajh ke khana", cmdEn: "Eat like an adult.", cmdHi: "Samajh ke khao." },
  small_steps: { label: "Small steps daily", en: "small steps, every single day", hi: "roz chhote steps", cmdEn: "Take the small step.", cmdHi: "Chhota step lo." },
  no_one: { label: "Nobody's coming to save you", en: "nobody is coming to save you", hi: "koi bachane nahi aayega", cmdEn: "Save yourself.", cmdHi: "Khud ko bachao." },
  mind: { label: "Body follows the mind", en: "the body follows the mind", hi: "body mind ke peeche chalti hai", cmdEn: "Fix the mind first.", cmdHi: "Pehle mind theek karo." },
  yesterday: { label: "Compete with yesterday", en: "the only competition is yesterday's you", hi: "competition sirf kal wale khud se hai", cmdEn: "Beat yesterday.", cmdHi: "Kal wale khud ko haraao." },
};

export const HARDEST_CHIPS: Record<string, Phrase> = {
  body_image: { label: "Body image", en: "how I saw my own body", hi: "apni body ko dekhne ka nazariya" },
  consistency: { label: "Staying consistent", en: "showing up when I didn't feel like it", hi: "mann na ho tab bhi aana" },
  diet: { label: "Diet", en: "fixing what I ate", hi: "khana theek karna" },
  motivation: { label: "Motivation dips", en: "the weeks my motivation disappeared", hi: "jab motivation gayab ho jaata tha" },
  comments: { label: "People's comments", en: "what people said about me", hi: "logon ki baatein" },
  no_results: { label: "No results for months", en: "months with no visible results", hi: "mahino tak koi result nahi" },
};

export interface StoryBank {
  start: string[];
  beliefs: string[];
  hardest: string;
  /** Optional: one detail only this creator would say, e.g. "52 kg at 19". */
  detail: string;
}
export const storyBankStore = createLocalStore<StoryBank | null>("rr_story_bank_v2", null);

/** What this script is about. Picking a different angle is the main source of variety. */
export type Angle = "start" | "belief" | "hardest" | "advice" | "timely";
export const ANGLES: { id: Angle; label: string }[] = [
  { id: "start", label: "Where I started" },
  { id: "belief", label: "One belief" },
  { id: "hardest", label: "The hardest part" },
  { id: "advice", label: "Advice to a beginner" },
  { id: "timely", label: "New-year push" },
];

/** Every script written on this phone: which Reel, angle and belief, so the next one can avoid repeating them. */
export interface ScriptHistoryItem {
  reel: string;
  angle: Angle;
  belief: string;
  at: string;
}
export const scriptHistoryStore = createLocalStore<ScriptHistoryItem[]>("rr_script_history", []);

/** The angle used least recently (never-used first), so "Write my script" defaults to something new. */
export function freshAngle(history: ScriptHistoryItem[]): Angle {
  const last = new Map<Angle, number>();
  history.forEach((h, i) => last.set(h.angle, i));
  return [...ANGLES].sort((a, b) => (last.get(a.id) ?? -1) - (last.get(b.id) ?? -1))[0]!.id;
}

/** The creator's belief used least recently, so two scripts in a row don't lean on the same idea. */
export function freshBelief(story: StoryBank, history: ScriptHistoryItem[]): string {
  const last = new Map<string, number>();
  history.forEach((h, i) => last.set(h.belief, i));
  const pool = story.beliefs.length ? story.beliefs : ["discipline"];
  return [...pool].sort((a, b) => (last.get(a) ?? -1) - (last.get(b) ?? -1))[0]!;
}

/* ---------- daily limit ---------- */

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
  angle: Angle;
  belief: string;
  lines: ScriptLine[];
  hooks: string[];
  caption: string;
  brollList: string[];
  words: number;
}

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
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

interface Slots {
  hook: string;
  stakes: string;
  points: string[];
  twist: string;
  cta: string;
  screenHook: string;
}

export interface ScriptOptions {
  len: ScriptLength;
  lang: ScriptLang;
  mode: ScriptMode;
  angle: Angle;
  /** The belief to lean on (use freshBelief). */
  belief: string;
  /** How many scripts this phone has written before: rotates the wording. */
  variant: number;
}

export function buildScript(reel: PreviewReel, story: StoryBank, o: ScriptOptions): Script {
  const hi = o.lang === "hinglish";
  const pick = <T,>(xs: T[]) => xs[o.variant % xs.length]!;
  const startP = START_CHIPS[story.start[0]!] ?? START_CHIPS["beginner"]!;
  const start = hi ? startP.hi : startP.en;
  const hardP = HARDEST_CHIPS[story.hardest] ?? HARDEST_CHIPS["consistency"]!;
  const hard = hi ? hardP.hi : hardP.en;
  const bel = BELIEF_CHIPS[o.belief] ?? BELIEF_CHIPS["discipline"]!;
  const belief = hi ? bel.hi : bel.en;
  const cmd = hi ? bel.cmdHi : bel.cmdEn;
  const others = story.beliefs.filter((b) => b !== o.belief).map((b) => BELIEF_CHIPS[b]).filter(Boolean);
  const other = (i: number) => (others[i] ? (hi ? others[i].hi : others[i].en) : belief);
  const detail = story.detail.trim();
  const withDetail = detail ? (hi ? ` (${detail})` : ` (${detail})`) : "";

  // The hook copies the SHAPE of the source Reel's opening: a command, a question, or "what people assume".
  const hookByStyle: Record<PreviewReel["hookStyle"], string> = {
    command: cmd,
    question: hi
      ? pick([`Sach mein ready ho badalne ke liye?`, `Kab tak "kal se" bologe?`])
      : pick([`Are you actually ready to change?`, `How long will you keep saying "from Monday"?`]),
    assumption: hi
      ? pick([`"Pain ne tumhe strong banaya na?"`, `"Tum toh naturally fit ho na?"`])
      : pick([`"That pain made you strong, right?"`, `"You're just naturally fit, right?"`]),
  };

  const byAngle: Record<Angle, Omit<Slots, "hook" | "screenHook">> = {
    start: {
      stakes: hi ? `Main ${start} tha${withDetail}. Mirror dekhna bhi mushkil lagta tha.` : `I was ${start}${withDetail}. Even the mirror felt heavy.`,
      points: hi
        ? [`Pehla din sabse bura tha. Par main aaya.`, `Phir ek cheez pakdi: ${belief}.`, `Aaj bhi wahi karta hoon, bas thoda zyada.`]
        : [`Day one was the worst. I still showed up.`, `Then I held on to one thing: ${belief}.`, `I still do the same thing today, just a little more.`],
      twist: hi ? `Badla body nahi, pehle main badla.` : `My body didn't change first. I did.`,
      cta: hi ? `Agar tum abhi wahan ho jahan main tha, save kar lo.` : `If you're where I was, save this for later.`,
    },
    belief: {
      stakes: hi ? `Ek line jisne mera ${pick(["saal", "game"])} badal diya: ${belief}.` : `One line changed my ${pick(["year", "training"])}: ${belief}.`,
      points: hi
        ? [`Mann nahi tha, tab bhi kiya. Wahi asli rep tha.`, `Jab result nahi dikha, tab bhi kiya.`, `Aur saath mein: ${other(0)}.`]
        : [`I did it on days I didn't want to. Those were the real reps.`, `I did it when nothing showed in the mirror.`, `And alongside it: ${other(0)}.`],
      twist: hi ? `Motivation aata-jaata hai. Ye nahi.` : `Motivation comes and goes. This doesn't.`,
      cta: hi ? `${cmd} Kal nahi, aaj.` : `${cmd} Not tomorrow. Today.`,
    },
    hardest: {
      stakes: hi ? `Sabse mushkil part training nahi tha. ${cap(hard)} tha${withDetail}.` : `The hardest part wasn't training. It was ${hard}${withDetail}.`,
      points: hi
        ? [`Kisi ko dikhta nahi tha andar kya chal raha hai.`, `Jo bacha gaya: ${belief}.`, `Ab wahi cheez meri strength hai.`]
        : [`Nobody could see what was going on inside.`, `What got me through: ${belief}.`, `Now that same thing is my strength.`],
      twist: hi ? `Strong hona goal nahi tha. Theek feel karna tha.` : `Being strong was never the goal. Feeling okay was.`,
      cta: hi ? `Agar tum bhi isse guzar rahe ho, comment mein "ME" likho.` : `If you're going through this too, comment "ME".`,
    },
    advice: {
      stakes: hi ? `Agar main ${start} wale khud ko 3 cheezein bata sakta:` : `If I could tell the ${start} version of me 3 things:`,
      points: hi ? [`Ek: ${belief}.`, `Do: ${other(0)}.`, `Teen: ${other(1)}.`] : [`One: ${belief}.`, `Two: ${other(0)}.`, `Three: ${other(1)}.`],
      twist: hi ? `Baaki sab noise hai.` : `Everything else is noise.`,
      cta: hi ? `Kisi beginner ko bhejo jise iski zaroorat hai.` : `Send this to a beginner who needs it.`,
    },
    timely: {
      stakes: hi ? `Naya saal aa raha hai. Wahi resolutions, wahi "kal se".` : `New year is coming. Same resolutions, same "from tomorrow".`,
      points: hi
        ? [`Is baar bas ek cheez: ${belief}.`, `Bade plan nahi. Roz ek chhota kaam.`, `31 December ka wait mat karo.`]
        : [`This time, just one thing: ${belief}.`, `No big plan. One small thing daily.`, `Don't wait for the 31st.`],
      twist: hi ? `Saal nahi badalta. Tum badalte ho.` : `The year doesn't change you. You do.`,
      cta: hi ? `Save karo aur 1 January ko khud ko yaad dilao.` : `Save this and remind yourself on January 1st.`,
    },
  };

  const a = byAngle[o.angle];
  const slots: Slots = { ...a, hook: hookByStyle[reel.hookStyle], screenHook: hookByStyle[reel.hookStyle] };
  const broll: Record<BeatKind, string> = {
    hook: pick(["Close-up, looking straight into the camera", "Walking into the gym, back to the camera"]),
    stakes: o.angle === "start" || o.angle === "hardest" ? "An old photo or clip of you (or a dark, empty shot)" : "Slow shot of your hands chalking up or gripping the bar",
    point: pick(["One clean set, side angle, steady pace", "Wide tripod shot of a full set"]),
    twist: "Mirror check: calm face, no flexing",
    cta: "Rack the weight and look back at the camera",
  };

  const plan = beatPlan(o.len);
  let t = 0;
  let pi = 0;
  const lines: ScriptLine[] = plan.map((p) => {
    const start = Math.round(t * 10) / 10;
    t += p.share * o.len;
    const say =
      p.kind === "hook" ? slots.hook : p.kind === "stakes" ? slots.stakes : p.kind === "twist" ? slots.twist : p.kind === "cta" ? slots.cta : slots.points[pi++ % slots.points.length]!;
    const screen = p.kind === "hook" ? slots.screenHook : say.length > 60 ? `${say.split(/[.?!]/)[0]}.` : say;
    return { kind: p.kind, start, end: Math.round(t * 10) / 10, say: o.mode === "spoken" ? say : "", screen, broll: broll[p.kind] };
  });

  const hooks = [
    slots.hook,
    hi ? `Main ${start} tha. Ab nahi.` : `I was ${start}. Not anymore.`,
    hi ? `${cap(hard)}? Haan, mere saath bhi hua.` : `${cap(hard)}? Yeah, me too.`,
  ];
  const tags = o.angle === "timely" ? "#newyear #fitnessjourney #discipline" : "#fitnessjourney #selfgrowth #gymmotivation";
  const caption = hi ? `${cap(belief)}. ${detail ? `${detail} se yahan tak. ` : ""}Agar ye tumhare liye hai, save karo 🤍\n\n${tags}` : `${cap(belief)}. ${detail ? `From ${detail} to here. ` : ""}If this is for you, save it 🤍\n\n${tags}`;
  const words = lines.reduce((n, l) => n + countWords(o.mode === "spoken" ? l.say : l.screen), 0);
  return { angle: o.angle, belief: o.belief, lines, hooks, caption, brollList: [...new Set(lines.map((l) => l.broll))], words };
}

/** What the voice reads: the spoken lines, or the on-screen text for text-only scripts. */
export function scriptForVoice(s: Script, mode: ScriptMode): string {
  return s.lines.map((l) => (mode === "spoken" ? l.say : l.screen)).filter(Boolean).join(" ");
}

export const voicePrefStore = createLocalStore<{ gender: "male" | "female"; energy: "intense" | "calm" | "fun" }>("rr_voice_pref", { gender: "male", energy: "intense" });

/** Whole script as plain text, for the copy button. */
export function scriptAsText(s: Script, mode: ScriptMode): string {
  const body = s.lines
    .map((l) => `[${l.start}–${l.end}s] ${l.kind.toUpperCase()}\n${mode === "spoken" ? `Say: ${l.say}\n` : ""}Screen: ${l.screen}\nB-roll: ${l.broll}`)
    .join("\n\n");
  return `${body}\n\nCaption:\n${s.caption}`;
}
