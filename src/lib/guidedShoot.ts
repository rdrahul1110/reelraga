import type { Shot, ShotBoard, ShotSetup, VoiceClip } from "./shotList";

/** Read the existing response defensively; do not alter the generated script or saved board. */
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const str = (value: unknown): string => typeof value === "string" && value.trim() ? value : "";
const strings = (value: unknown): string[] => Array.isArray(value) ? value.map(str).filter(Boolean) : [];
const numeric = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const nonnegative = (value: unknown) => Math.max(0, numeric(value) ?? 0);
const pick = (value: unknown, choices: readonly string[]) => choices.includes(str(value)) ? str(value) : "";
const positiveId = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
export const isTextCard = (s: Shot) => !s.say.length && (s.layout === "text_card" || s.size === "text_card");
export const canCompleteShot = (s: Shot) => isTextCard(s) ? Boolean(s.on_screen) : Boolean(s.say.length || s.action || s.on_screen);

export interface GuidedPlan {
  board: ShotBoard;
  order: number[];
  dialogueKnown: number[];
  /** Null means the response did not supply a usable timing estimate. */
  seconds: Record<number, number | null>;
  orderFallback: boolean;
  previewReady: boolean;
  version: string;
}

export function prepareGuidedPlan(input: unknown): GuidedPlan | null {
  const raw = record(input);
  if (!Array.isArray(raw["shots"]) || !raw["shots"].length) return null;
  const shots: Shot[] = [];
  const seen = new Set<number>();
  const dialogueKnown: number[] = [];
  const seconds: Record<number, number | null> = {};
  for (const item of raw["shots"]) {
    const s = record(item);
    const n = s["n"];
    // An ambiguous shot number cannot safely be marked complete or mapped to a voice clip.
    if (!positiveId(n) || seen.has(n)) return null;
    seen.add(n);
    const say = strings(s["say"]);
    if (Array.isArray(s["say"]) && s["say"].every((x) => typeof x === "string")) dialogueKnown.push(n);
    const start = numeric(s["t0"]), end = numeric(s["t1"]);
    const words = say.join(" ").split(/\s+/).filter(Boolean).length;
    const pause = Math.min(2.5, nonnegative(s["pause_after"]));
    const span = start !== null && end !== null && start >= 0 && end > start ? end - start : null;
    const estimate = span !== null && Number.isFinite(span) ? span : words ? Math.max(1.5, words / 2.7 + pause + 0.35) : null;
    seconds[n] = estimate !== null && Number.isFinite(estimate) ? estimate : null;
    shots.push({
      n, say, words, pause_after: pause, t0: start !== null && start >= 0 ? start : 0,
      t1: span !== null ? end! : (start !== null && start >= 0 ? start : 0) + (seconds[n] ?? 0),
      beat_name: str(s["beat_name"]), setup: str(s["setup"]), size: pick(s["size"], ["extreme_close", "close", "medium", "waist", "full", "wide", "hands_only", "top_down", "text_card"]), angle: pick(s["angle"], ["eye", "low", "high", "overhead"]),
      layout: pick(s["layout"], ["full", "top_inset", "text_card"]), inset: str(s["inset"]), action: str(s["action"]), on_screen: str(s["on_screen"]),
      feel: str(s["feel"]), text_pos: pick(s["text_pos"], ["top", "middle", "bottom"]), cut: pick(s["cut"], ["start", "hard_cut", "jump_cut", "punch_in", "whip"]), breakout_did: str(s["breakout_did"]),
      why: str(s["why"]), check: str(s["check"]),
    });
  }
  if (!shots.some(canCompleteShot)) return null;
  const setups: ShotSetup[] = [];
  const setupIds = new Set<string>();
  for (const item of Array.isArray(raw["setups"]) ? raw["setups"] : []) {
    const x = record(item), id = str(x["id"]);
    if (!id || setupIds.has(id)) continue;
    setupIds.add(id);
    setups.push({ id, place: str(x["place"]), phone: str(x["phone"]), light: str(x["light"]), props: strings(x["props"]), wear: str(x["wear"]) });
  }
  const order: number[] = [];
  const ordered = new Set<number>();
  let orderFallback = !Array.isArray(raw["shoot_order"]) || !raw["shoot_order"].length;
  for (const item of Array.isArray(raw["shoot_order"]) ? raw["shoot_order"] : []) {
    const g = record(item);
    if (!Array.isArray(g["shots"])) { orderFallback = true; continue; }
    for (const n of g["shots"]) {
      if (!positiveId(n) || !seen.has(n) || ordered.has(n)) { orderFallback = true; continue; }
      ordered.add(n);
      order.push(n);
    }
  }
  for (const s of shots) if (!ordered.has(s.n)) { orderFallback = true; order.push(s.n); }
  const shoot_order: ShotBoard["shoot_order"] = [];
  const byNumber = new Map(shots.map((s) => [s.n, s]));
  for (const n of order) {
    const id = byNumber.get(n)!.setup;
    const last = shoot_order.at(-1);
    if (last && last.setup === id) last.shots.push(n);
    else shoot_order.push({ setup: id, shots: [n] });
  }
  const board: ShotBoard = {
    shots, setups, shoot_order,
    inset_list: [...new Set([...strings(raw["inset_list"]), ...shots.map((s) => s.inset).filter(Boolean)])],
    retake_tips: strings(raw["retake_tips"]), total: shots.reduce((sum, s) => sum + (seconds[s.n] ?? 0), 0),
  };
  // Exact normalized content, not a timestamp or an LLM call; quota/token metadata does not invalidate filming.
  const version = JSON.stringify({ board, order, dialogueKnown, seconds, orderFallback });
  return { board, order, dialogueKnown, seconds, orderFallback, previewReady: shots.every((s) => dialogueKnown.includes(s.n) && seconds[s.n] !== null && canCompleteShot(s)), version };
}

export interface GuideProgress { version: string; done: number[]; skipped: number[]; active: number | null; updatedAt: string }
export function readGuideProgress(plan: GuidedPlan, value: unknown): GuideProgress {
  const r = record(value);
  const clean = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((n): n is number => positiveId(n) && plan.order.includes(n)))] : [];
  const fresh: GuideProgress = { version: plan.version, done: [], skipped: [], active: plan.order[0] ?? null, updatedAt: "" };
  if (r["version"] !== plan.version) return fresh;
  const available = new Set(plan.board.shots.filter(canCompleteShot).map((s) => s.n));
  const done = clean(r["done"]).filter((n) => available.has(n));
  const active = r["active"];
  return { ...fresh, done, skipped: clean(r["skipped"]).filter((n) => !done.includes(n)), active: positiveId(active) && plan.order.includes(active) ? active : fresh.active, updatedAt: str(r["updatedAt"]) };
}
export function setShotStatus(plan: GuidedPlan, progress: GuideProgress, n: number, status: "done" | "skip" | "retake"): GuideProgress {
  const p = readGuideProgress(plan, progress);
  const shot = plan.board.shots.find((s) => s.n === n);
  if (!shot || (status === "done" && !canCompleteShot(shot))) return p;
  if (status === "skip" && p.done.includes(n)) return p;
  return { ...p, done: status === "done" ? [...p.done.filter((x) => x !== n), n] : p.done.filter((x) => x !== n),
    skipped: status === "skip" ? [...p.skipped.filter((x) => x !== n), n] : p.skipped.filter((x) => x !== n) };
}
export function nextUnfinished(plan: GuidedPlan, progress: GuideProgress): number | null {
  return plan.order.find((n) => !progress.done.includes(n)) ?? null;
}
export function guidedSeconds(plan: GuidedPlan, n: number, clips: VoiceClip[] | null): number | null {
  const clip = clips?.find((c) => c.n === n && Number.isFinite(c.dur) && c.dur > 0);
  const value = clip ? clip.dur + 0.35 : plan.seconds[n];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}
export const estimatedSecondsLabel = (seconds: number | null): string | null =>
  seconds === null || !Number.isFinite(seconds) || seconds <= 0 ? null : `~${seconds.toFixed(1)}s`;
