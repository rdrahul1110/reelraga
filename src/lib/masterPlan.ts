import type { ShotStep } from "@/lib/local";

/**
 * Master plan for the user's next Reel, built only from shot-plan steps they added.
 * Pure: steps in, plan out. Choices the user made ("Pick one") come in as `state`.
 */
export type StageKey = "prepare" | "setup" | "shoot" | "edit" | "post";

export interface MasterState {
  /** Reel whose song (and timed shots) this plan is for. */
  song_video?: string;
  /** Pick-one answers: group key → chosen text. */
  choices: Record<string, string>;
}

export interface SourceReel {
  video_id: string;
  handle: string;
  song: string | null;
  role: "singer" | "guitarist";
  steps: number;
}
export interface MasterStep {
  kind: "step";
  id: string;
  text: string;
  /** Handles of the Reels this came from; empty when we suggested it. */
  from: string[];
  suggested: boolean;
  /** Saved step keys behind this line, so Remove can drop them all. */
  keys: string[];
}
export interface MasterPick {
  kind: "pick";
  id: string;
  label: string;
  options: { text: string; from: string[]; keys: string[] }[];
  chosen: string | null;
}
export type MasterItem = MasterStep | MasterPick;
export interface MasterStage {
  key: StageKey;
  title: string;
  minutes: number;
  items: MasterItem[];
}
export interface MasterPlan {
  reels: SourceReel[];
  chosen: SourceReel | null;
  stages: MasterStage[];
  open_picks: number;
  gear: string[];
  total_minutes: number;
}

const STAGES: { key: StageKey; title: string; minutes: number }[] = [
  { key: "prepare", title: "Prepare", minutes: 15 },
  { key: "setup", title: "Set up", minutes: 10 },
  { key: "shoot", title: "Shoot", minutes: 15 },
  { key: "edit", title: "Edit", minutes: 10 },
  { key: "post", title: "Post", minutes: 5 },
];

/** Steps tied to one song, so they come only from the chosen Reel. */
const SONG_SPECIFIC = new Set(["song:part", "song:length", "text:hookline", "text:caption"]);

/** Step ids that answer the same question are compared together. */
const GROUP: Record<string, { group: string; label: string }> = {
  "setup:light": { group: "light", label: "Light" },
  "setup:background": { group: "background", label: "Background" },
  "setup:frame": { group: "frame", label: "Framing" },
  "setup:sound": { group: "sound", label: "Sound" },
  "text:lyrics": { group: "screen_text", label: "On-screen text" },
  "text:title": { group: "screen_text", label: "On-screen text" },
};

function stageFor(card: string, step: string): StageKey {
  if (card === "song") return "prepare";
  if (card === "setup") return "setup";
  if (card === "shots") return "shoot";
  if (card === "text") return step === "caption" ? "post" : "edit";
  if (card === "post") return step === "cover" ? "edit" : step === "music" ? "post" : "shoot";
  if (card === "edit") return "edit";
  return "prepare";
}

const stepIdOf = (s: ShotStep) => s.key.split(":").slice(2).join(":");

const SUGGESTED: { stage: StageKey; card: string; id: string; text: string }[] = [
  { stage: "setup", card: "setup", id: "light", text: "Face your main light (a window or lamp) and switch off the overhead tube light." },
  { stage: "setup", card: "setup", id: "frame", text: "Phone vertical and steady on a stand or a stack of books; check your face (and guitar, if you play) fit in the frame." },
  { stage: "setup", card: "setup", id: "sound", text: "Pick a quiet room with curtains or a bed nearby to soak up echo." },
  { stage: "shoot", card: "post", id: "test", text: "Record a 5-second test and check it with earphones before the full take." },
];

const GEAR: { re: RegExp; item: string }[] = [
  { re: /lamp|fairy/i, item: "A warm lamp or fairy lights" },
  { re: /ring light/i, item: "Ring light (or a window in front of you)" },
  { re: /stand|books/i, item: "Phone stand (or a stack of books)" },
  { re: /earphones/i, item: "Wired earphones" },
  { re: /\bmic\b/i, item: "Your mic" },
  { re: /tuner/i, item: "A tuner app" },
  { re: /capcut|captions sticker/i, item: "CapCut or Instagram's captions sticker" },
];

export function buildMasterPlan(all: ShotStep[], state: MasterState): MasterPlan {
  const byReel = new Map<string, SourceReel>();
  for (const s of all) {
    const r = byReel.get(s.video_id) ?? { video_id: s.video_id, handle: s.handle, song: s.song, role: s.role, steps: 0 };
    r.steps += 1;
    byReel.set(s.video_id, r);
  }
  const reels = [...byReel.values()];
  const songReels = reels.filter((r) => all.some((s) => s.video_id === r.video_id && (s.card === "shots" || s.card === "edit" || SONG_SPECIFIC.has(`${s.card}:${stepIdOf(s)}`))));
  const chosen =
    reels.find((r) => r.video_id === state.song_video) ?? (songReels.length === 1 ? songReels[0] : reels.length === 1 ? reels[0] : null) ?? null;

  const items: Record<StageKey, MasterItem[]> = { prepare: [], setup: [], shoot: [], edit: [], post: [] };
  const seen = new Map<string, { stage: StageKey; label: string | null; options: Map<string, { from: Set<string>; keys: string[] }> }>();

  for (const s of all) {
    const step = stepIdOf(s);
    const id = `${s.card}:${step}`;
    // Timed shots and app editing steps are written for one Reel, so they follow the chosen song.
    const songOnly = s.card === "shots" || s.card === "edit" || SONG_SPECIFIC.has(id);
    if (songOnly && s.video_id !== chosen?.video_id) continue;
    const g = GROUP[id];
    const groupKey = songOnly ? `${id}@${s.video_id}` : (g?.group ?? id);
    const entry = seen.get(groupKey) ?? { stage: stageFor(s.card, step), label: g?.label ?? null, options: new Map() };
    const opt = entry.options.get(s.text) ?? { from: new Set<string>(), keys: [] };
    opt.from.add(s.handle);
    opt.keys.push(s.key);
    entry.options.set(s.text, opt);
    seen.set(groupKey, entry);
  }

  for (const [groupKey, e] of seen) {
    const options = [...e.options.entries()].map(([text, o]) => ({ text, from: [...o.from], keys: o.keys }));
    if (options.length === 1 || !e.label) {
      for (const o of options) items[e.stage].push({ kind: "step", id: `${groupKey}:${o.text}`, text: o.text, from: o.from, suggested: false, keys: o.keys });
    } else {
      const pick = state.choices[groupKey];
      items[e.stage].push({ kind: "pick", id: groupKey, label: e.label, options, chosen: options.some((o) => o.text === pick) ? pick! : null });
    }
  }

  // Fill gaps in the essentials so the plan is complete; marked as suggested.
  for (const sug of SUGGESTED) {
    const groupKey = GROUP[`${sug.card}:${sug.id}`]?.group ?? `${sug.card}:${sug.id}`;
    if (all.length > 0 && !seen.has(groupKey)) items[sug.stage].push({ kind: "step", id: `suggested:${groupKey}`, text: sug.text, from: [], suggested: true, keys: [] });
  }

  // Shots read in time order (hook, standout, ending).
  const order = ["shot-hook", "shot-peak", "shot-end"];
  const rank = (i: MasterItem) => order.findIndex((o) => i.id.startsWith(`shots:${o}`));
  items.shoot.sort((a, b) => (rank(a) === -1 ? 9 : rank(a)) - (rank(b) === -1 ? 9 : rank(b)));

  const stages = STAGES.map((s) => ({ ...s, items: items[s.key] })).filter((s) => s.items.length > 0);
  const texts = stages.flatMap((s) => s.items.flatMap((i) => (i.kind === "step" ? [i.text] : i.chosen ? [i.chosen] : [])));
  const gear = GEAR.filter((g) => texts.some((t) => g.re.test(t))).map((g) => g.item);
  if (chosen?.role === "guitarist" && !gear.includes("A tuner app")) gear.push("A tuner app");

  return {
    reels,
    chosen,
    stages,
    open_picks: (reels.length > 1 && !chosen ? 1 : 0) + stages.reduce((n, s) => n + s.items.filter((i) => i.kind === "pick" && !i.chosen).length, 0),
    gear,
    total_minutes: stages.reduce((n, s) => n + s.minutes, 0),
  };
}
