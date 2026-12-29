import type { WrittenScript } from "@/lib/api";

export interface Shot {
  n: number; t0: number; t1: number; beat_name: string; say: string[]; pause_after: number; setup: string;
  size: string; angle: string; layout: string; inset: string; action: string; on_screen: string; feel?: string; text_pos: string;
  cut: string; breakout_did: string; why: string; check: string; words: number;
}
export interface ShotSetup { id: string; place: string; phone: string; light: string; props: string[]; wear: string }
export interface ShotBoard {
  shots: Shot[]; setups: ShotSetup[]; shoot_order: { setup: string; shots: number[] }[];
  inset_list: string[]; retake_tips: string[]; total: number; left?: number;
}
export interface VoiceClip { n: number; url: string; dur: number }

/** "No voice" timing: a relaxed beginner pace, in words per second. */
export const CALM_WPS = 2.7;
const BREATH = 0.35;

/** Start and end of every shot: from the real voice clips when there are any, else from the words at a relaxed pace. */
export function shotTiming(shots: Pick<Shot, "n" | "words" | "pause_after" | "t0" | "t1">[], clips?: Pick<VoiceClip, "n" | "dur">[] | null) {
  let at = 0;
  const out = shots.map((s) => {
    const clip = clips?.find((c) => c.n === s.n);
    const dur = clip ? clip.dur : s.words / CALM_WPS;
    const len = clip ? clip.dur + BREATH : s.words ? Math.max(1.5, dur + (s.pause_after || 0) + BREATH) : Math.max(1.5, s.t1 - s.t0);
    const o = { n: s.n, dur, t0: at, t1: at + len };
    at += len;
    return o;
  });
  return { shots: out, total: at };
}

/** Changes when any spoken line (or, in a silent part, its text on screen) changes, so an old shot list is never shown for a new script. */
export const scriptFingerprint = (s: WrittenScript) => s.beats.map((b) => (b.lines.length ? b.lines.map((l) => l.text).join("|") : b.on_screen)).join("||");

/** The filming order as plain steps: same phone position together, then same framing together. */
export function filmingSteps(b: ShotBoard, sizeLabel: (s: string) => string) {
  const steps: { title: string; detail: string }[] = [];
  for (const g of b.shoot_order) {
    const su = b.setups.find((x) => x.id === g.setup);
    steps.push({ title: `Set up ${g.setup}${su ? `: ${su.phone}` : ""}`, detail: su ? `${su.light.replace(/\.$/, "")}. Do every take below without moving the phone.` : "" });
    const groups: { size: string; shots: Shot[] }[] = [];
    for (const n of g.shots) {
      const x = b.shots.find((s) => s.n === n);
      if (!x) continue;
      const last = groups[groups.length - 1];
      if (last && last.size === x.size) last.shots.push(x);
      else groups.push({ size: x.size, shots: [x] });
    }
    for (const x of groups)
      steps.push({
        title: `${sizeLabel(x.size)}: shot${x.shots.length > 1 ? "s" : ""} ${x.shots.map((s) => s.n).join(", ")}`,
        detail: x.shots.map((s) => (s.say[0] ? `“${s.say[0].split(/\s+/).slice(0, 6).join(" ")}…”` : "silent shot")).join(" · "),
      });
  }
  steps.push({ title: "Edit back in Reel order", detail: `Shots 1 to ${b.shots.length}. Then add the text and photos from the cards.` });
  return steps;
}
