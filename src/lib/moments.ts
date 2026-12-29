/**
 * "Watch for these 3 moments" — turns a fashion/GRWM Reel's analysis into a recipe (chips) and three timed moments,
 * each with a storyboard (a drawn frame + what's on screen + how it's said + what to copy).
 *
 * Fixed rules, no AI here:
 *  - With a saved beat timeline (reel_notes): the hook beat, then the two most useful later beats
 *    (twist > payoff > demo > cta > point > setup), in time order.
 *  - Without one: built from the tags — first 2 seconds (hook), the middle (format), the end (call to action or loop).
 * We only show what the analysis wrote (shot descriptions, short on-screen text); never stills from the creator's video.
 */
import type { StyleReel, StyleTag } from "./api";
import { createLocalStore } from "./local";

export type FrameKind = "mirror" | "fullbody" | "closeup" | "talking" | "outdoor" | "wide";

export interface TimelineBeat {
  start: number;
  end: number;
  beat: string;
  shot: string | null;
  text: string | null;
}

export interface Moment {
  key: string;
  start: number;
  end: number | null;
  icon: string;
  title: string;
  sub: string;
  frame: FrameKind;
  frameText: string | null;
  shot: string;
  screen: string;
  say: string;
  copy: string;
  /** Why viewers love it (deep-watch moments only). */
  why?: string;
}

export interface RecipeChip {
  key: string;
  text: string;
}

const val = (tags: StyleTag[], key: string) => tags.find((t) => t.key === key)?.value ?? null;

/* ---------- recipe at a glance ---------- */

const HOOK_CHIP: Record<string, string> = {
  problem: "🪝 Starts with a problem",
  question: "🪝 Opens with a question",
  result_first: "🪝 Final look first",
  bold_text_claim: "🪝 Bold text claim",
  product_closeup: "🪝 Product close-up",
  relatable_moment: "🪝 Relatable moment",
  talking_to_camera: "🪝 Talks to camera",
  transition_reveal: "🪝 Transition reveal",
};
const SOUND_CHIP: Record<string, string> = {
  talking: "🎙 Talking",
  voiceover: "🎙 Voiceover",
  music_only: "🎵 Music only",
  asmr_natural: "🔊 Natural sound",
  trending_audio: "🎵 Trending audio",
};
const CAMERA_CHIP: Record<string, string> = {
  pov: "🎥 POV",
  mixed: "🎥 Mixed shots",
  closeups: "🎥 Close-ups",
  front_camera: "🤳 Front camera",
  mirror_selfie: "🪞 Mirror selfie",
  tripod_full_body: "🎥 Tripod, full body",
};
const CTA_CHIP: Record<string, string> = {
  save: "📌 Ends with “save this”",
  follow: "➕ Ends with “follow”",
  shop_links: "🛍 Shop links",
  link_in_bio: "🔗 Link in bio",
  comment_keyword: "💬 Comment a keyword",
};

export function recipeChips(r: Pick<StyleReel, "tags" | "duration_sec">): RecipeChip[] {
  const t = r.tags;
  const out: RecipeChip[] = [];
  const hook = val(t, "hook_type");
  if (hook && HOOK_CHIP[hook]) out.push({ key: "hook", text: HOOK_CHIP[hook] });
  if (r.duration_sec) out.push({ key: "len", text: `⏱ ${Math.round(r.duration_sec)}s` });
  const sound = val(t, "audio_type");
  if (sound && SOUND_CHIP[sound]) out.push({ key: "sound", text: SOUND_CHIP[sound] });
  const cam = val(t, "shot_type");
  if (cam && CAMERA_CHIP[cam]) out.push({ key: "cam", text: CAMERA_CHIP[cam] });
  const face = val(t, "face_first_second");
  if (face === "true") out.push({ key: "face", text: "🙂 Face in 1st second" });
  if (face === "false") out.push({ key: "face", text: "🙈 No face at first" });
  const cta = val(t, "cta");
  if (cta && CTA_CHIP[cta]) out.push({ key: "cta", text: CTA_CHIP[cta] });
  if (val(t, "price_shown") === "true") out.push({ key: "price", text: "₹ Prices shown" });
  return out.slice(0, 6);
}

/* ---------- storyboard frame ---------- */

export function frameFor(shotText: string | null, shotType: string | null, setting: string | null): FrameKind {
  const s = (shotText ?? "").toLowerCase();
  if (/mirror/.test(s) || shotType === "mirror_selfie" || setting === "mirror") return "mirror";
  if (/close|holding up|lips|face|product|applying/.test(s) || shotType === "closeups") return "closeup";
  if (/talk|to the camera|speaking/.test(s) || shotType === "front_camera") return "talking";
  if (/outdoor|street|park|outside|store|mall/.test(s) || setting === "outdoor_street") return "outdoor";
  if (/full|standing|walk|pose|posing|outfit/.test(s) || shotType === "tripod_full_body") return "fullbody";
  return "wide";
}

/* ---------- moments ---------- */

const SAY: Record<string, string> = {
  talking: "Talks straight to camera, casual and quick.",
  voiceover: "A voiceover over the clips; no talking on camera.",
  music_only: "No talking. The music and the text do the work.",
  asmr_natural: "No music: natural sounds (fabric, makeup, packaging).",
  trending_audio: "A trending audio; no talking.",
};

const HOOK_MOMENT: Record<string, { title: string; copy: string }> = {
  problem: { title: "Shows the problem first", copy: "Open on the “before”: the messy wardrobe or bare face your viewer recognises." },
  question: { title: "Asks a question on screen", copy: "Put one short question on screen in the first second." },
  result_first: { title: "Shows the final look first", copy: "Start with the finished look, then show how you got there." },
  bold_text_claim: { title: "A bold line on screen", copy: "One bold claim, under 8 words, before anything else." },
  product_closeup: { title: "Opens on the product, up close", copy: "Fill the frame with the one item the Reel is about." },
  relatable_moment: { title: "Opens on a relatable moment", copy: "Act out a moment your viewer has lived (“when you have nothing to wear…”)." },
  talking_to_camera: { title: "Talks to camera from the first second", copy: "Look into the lens and say your first line straight away. No intro." },
  transition_reveal: { title: "A quick transition reveal", copy: "Snap, cut, new look. Do the reveal inside the first 2 seconds." },
};

/** The opening, worded so it never contradicts the sound ("talks to camera" on a Reel with no talking). */
function hookMoment(hook: string | null, sound: string | null): { title: string; copy: string } {
  const silent = sound != null && sound !== "talking" && sound !== "voiceover";
  if (hook === "talking_to_camera" && silent)
    return { title: "Looks straight into the camera", copy: "Face the lens in the first second. Eye contact stops the scroll, even without talking." };
  return HOOK_MOMENT[hook ?? ""] ?? { title: "The first 2 seconds", copy: "Show your strongest moment first." };
}

const MIDDLE_MOMENT: Record<string, { icon: string; title: string; copy: string }> = {
  ootd: { icon: "👗", title: "The full outfit, piece by piece", copy: "Show the whole look, then 3–4 quick details (shoes, bag, jewellery)." },
  review: { icon: "⭐", title: "Uses it on camera, then a verdict", copy: "Show it working, then say one clear verdict." },
  transition: { icon: "✨", title: "Cuts on the beat between looks", copy: "Change outfit on every beat; same spot, same framing." },
  grwm_silent: { icon: "💄", title: "Getting ready, step by step, no talking", copy: "One step per clip, 2–3 seconds each, text labels for each product." },
  grwm_talking: { icon: "💬", title: "Chats while getting ready", copy: "Do each step while telling one small story or tip." },
  try_on_haul: { icon: "🛍", title: "Tries each piece on", copy: "One piece per cut: item, then on you, then a quick reaction." },
  before_after: { icon: "🔁", title: "Before → after", copy: "Same angle and light for both, so the change is obvious." },
  outfit_ideas: { icon: "👚", title: "Several looks, one after another", copy: "3–5 looks, same spot, a quick label for each." },
  makeup_tutorial: { icon: "🖌", title: "Shows each step, close up", copy: "Close-up for every step, and name the product on screen." },
  one_item_styled: { icon: "🔄", title: "One item, styled different ways", copy: "Keep the hero item in every look so the idea is clear." },
  skincare_routine: { icon: "🧴", title: "Routine in order, one product at a time", copy: "Hold each product to camera, then apply. Label them." },
};

const END_MOMENT: Record<string, { icon: string; title: string; copy: string }> = {
  save: { icon: "📌", title: "Asks you to save it", copy: "End with “save this for your next…” so it sticks." },
  follow: { icon: "➕", title: "Asks you to follow", copy: "Close with “follow for more looks”, said or on screen." },
  shop_links: { icon: "🛍", title: "Points to shop links", copy: "End with where to buy, in one line." },
  link_in_bio: { icon: "🔗", title: "Points to the link in bio", copy: "One line at the end: “links in bio”." },
  comment_keyword: { icon: "💬", title: "Asks for a comment keyword", copy: "Ask viewers to comment one word for the links: it boosts comments." },
};

const BEAT_COPY: Record<string, { icon: string; title: string; copy: string }> = {
  hook: { icon: "🪝", title: "The opening", copy: "Copy the shape of this opening, not the words." },
  setup: { icon: "🧭", title: "Sets up what's coming", copy: "Tell viewers in one line what they're about to get." },
  point: { icon: "💡", title: "The main point", copy: "One idea per clip; keep it short." },
  demo: { icon: "🎬", title: "Shows it, doesn't tell it", copy: "Show the thing working on camera instead of describing it." },
  twist: { icon: "🔀", title: "The twist", copy: "Flip what the viewer expects; this is what gets shared." },
  payoff: { icon: "🎯", title: "The payoff", copy: "Deliver what the opening promised, clearly." },
  cta: { icon: "📣", title: "The ending ask", copy: "End with one clear ask: save, follow, or comment." },
  performance: { icon: "🎥", title: "The main shot", copy: "Keep the camera steady and let the moment play." },
  other: { icon: "🎥", title: "A key moment", copy: "Notice the framing and the text here." },
};
const BEAT_PRIORITY = ["twist", "payoff", "demo", "cta", "point", "setup", "performance", "other"];

function fromTimeline(r: Pick<StyleReel, "tags">, tl: TimelineBeat[]): Moment[] {
  const sound = val(r.tags, "audio_type");
  const shotType = val(r.tags, "shot_type");
  const setting = val(r.tags, "setting");
  const say = SAY[sound ?? ""] ?? "Notice the pace: short clips, no dead air.";
  const first = tl[0]!;
  const rest = tl.slice(1);
  const picked = [...rest]
    .sort((a, b) => BEAT_PRIORITY.indexOf(a.beat) - BEAT_PRIORITY.indexOf(b.beat) || a.start - b.start)
    .filter((b, i, arr) => arr.findIndex((x) => x.beat === b.beat) === i) // one of each kind first
    .slice(0, 2);
  while (picked.length < 2 && rest.length > picked.length) {
    const next = rest.find((b) => !picked.includes(b));
    if (!next) break;
    picked.push(next);
  }
  const beats = [first, ...picked.sort((a, b) => a.start - b.start)];
  const hookTag = val(r.tags, "hook_type");
  return beats.map((b, i) => {
    const base = BEAT_COPY[b.beat] ?? BEAT_COPY["other"]!;
    const hookCopy = i === 0 && hookTag && HOOK_MOMENT[hookTag] ? hookMoment(hookTag, sound) : null;
    const title = hookCopy?.title ?? base.title;
    return {
      key: `tl${i}`,
      start: b.start,
      end: b.end,
      icon: i === 0 ? "🪝" : base.icon,
      title,
      // The opening's on-screen line is the hook worth reading; later subtitle fragments ("at that") say little, so show the shot.
      sub: i === 0 && b.text ? `On screen: “${b.text.split(" | ")[0]!.slice(0, 40)}”` : (b.shot ?? base.title).slice(0, 60),
      frame: frameFor(b.shot, shotType, setting),
      frameText: b.text ? b.text.split(" | ")[0]!.slice(0, 32) : null,
      shot: b.shot ?? "—",
      screen: b.text ? b.text.replace(/ \| /g, " · ") : "No text on screen here.",
      say,
      copy: hookCopy?.copy ?? base.copy,
    };
  });
}

function fromTags(r: Pick<StyleReel, "tags" | "duration_sec" | "first_3s_text">): Moment[] {
  const t = r.tags;
  const dur = r.duration_sec && r.duration_sec > 4 ? r.duration_sec : null;
  const sound = val(t, "audio_type");
  const shotType = val(t, "shot_type");
  const setting = val(t, "setting");
  const say = SAY[sound ?? ""] ?? "Notice the pace: short clips, no dead air.";
  const cam = CAMERA_CHIP[shotType ?? ""]?.replace(/^\S+ /, "") ?? "Phone camera";
  const where = t.find((x) => x.key === "setting")?.value_label;
  const shotLine = `${cam}${where ? `, ${where.toLowerCase()}` : ""}.`;
  const out: Moment[] = [];

  const hook = val(t, "hook_type");
  const h = hookMoment(hook, sound);
  out.push({
    key: "hook",
    start: 0,
    end: 2,
    icon: "🪝",
    title: h.title,
    sub: r.first_3s_text ? `On screen: “${r.first_3s_text.slice(0, 40)}”` : "The first 2 seconds",
    frame: frameFor(null, hook === "product_closeup" ? "closeups" : shotType, setting),
    frameText: r.first_3s_text ? r.first_3s_text.slice(0, 32) : null,
    shot: shotLine,
    screen: r.first_3s_text ?? "No text in the first seconds.",
    say,
    copy: h.copy,
  });

  const format = val(t, "format");
  const m = MIDDLE_MOMENT[format ?? ""];
  if (m) {
    out.push({
      key: "middle",
      start: 2,
      end: dur ? Math.max(3, Math.round(dur * 0.8)) : null,
      icon: m.icon,
      title: m.title,
      sub: val(t, "pacing") === "fast" ? "Fast cuts, on the beat" : val(t, "pacing") === "one_take" ? "One take, no cuts" : "The middle of the Reel",
      frame: frameFor(null, shotType, setting),
      frameText: null,
      shot: shotLine,
      screen: t.find((x) => x.key === "text_style")?.value_label ?? "—",
      say,
      copy: m.copy,
    });
  }

  const cta = val(t, "cta");
  const e = END_MOMENT[cta ?? ""];
  const endStart = dur ? Math.max(3, Math.round(dur * 0.8)) : 0;
  out.push(
    e
      ? { key: "end", start: endStart, end: dur ? Math.round(dur) : null, icon: e.icon, title: e.title, sub: "The last seconds", frame: frameFor(null, shotType, setting), frameText: null, shot: shotLine, screen: "The ask, said or on screen.", say, copy: e.copy }
      : {
          key: "end",
          start: endStart,
          end: dur ? Math.round(dur) : null,
          icon: "🔁",
          title: "Ends without an ask, so it loops",
          sub: "The last seconds",
          frame: frameFor(null, shotType, setting),
          frameText: null,
          shot: shotLine,
          screen: "No call to action.",
          say,
          copy: "End on your best frame with no outro, so the replay feels seamless.",
        },
  );
  return out.slice(0, 3);
}

export function buildMoments(
  r: Pick<StyleReel, "tags" | "duration_sec" | "first_3s_text"> & { timeline?: TimelineBeat[] | null; deep_watch?: StyleReel["deep_watch"] },
): { source: "deep" | "timeline" | "tags"; moments: Moment[] } {
  const dm = fromDeepWatch(r.deep_watch);
  if (dm.length >= 2) return { source: "deep", moments: dm };
  if (r.timeline && r.timeline.length >= 2) return { source: "timeline", moments: fromTimeline(r, r.timeline) };
  return { source: "tags", moments: fromTags(r) };
}

/** "0:00", "0:09", "1:05" */
export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/* ---------- saved moments (Plan tab notes) ---------- */

export interface SavedMoment {
  id: string; // `${videoId}:${key}`
  videoId: string;
  handle: string;
  start: number;
  title: string;
  copy: string;
  at: string;
}
export const savedMomentsStore = createLocalStore<SavedMoment[]>("rr_saved_moments", []);

/* ---------- moments from a deep watch (Gemini frame-by-frame) ---------- */

/** "1:05" or "1:05-1:08" -> 65 */
export function clockToSec(t: string | null | undefined): number | null {
  const m = /^(\d+):(\d{1,2})/.exec((t ?? "").trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function fromDeepWatch(dw: StyleReel["deep_watch"] | null | undefined): Moment[] {
  const top = dw?.top_moments ?? [];
  const slices = (dw?.timeline ?? []).map((x) => ({ ...x, s: clockToSec(x.t) ?? 0 }));
  return top.slice(0, 3).map((m, i) => {
    const start = typeof m.start_sec === "number" ? m.start_sec : clockToSec(m.t) ?? 0;
    // the slice that covers this moment (last slice starting at or before it)
    const sl = [...slices].reverse().find((x) => x.s <= start) ?? slices[0];
    const shot = sl?.visual ?? "";
    return {
      key: `deep-${i}`,
      start,
      end: null,
      icon: i === 0 ? "🎬" : i === 1 ? "😂" : "💡",
      title: m.title,
      sub: m.notice,
      frame: frameFor(shot, null, null),
      frameText: sl?.screen_text ?? null,
      shot: shot || "—",
      screen: sl?.screen_text || "No text on screen",
      say: sl?.spoken ? `“${sl.spoken}”` : sl?.sound || "No words here",
      copy: m.try_it,
      why: m.why,
    };
  });
}
