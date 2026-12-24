import type { DeepPlan } from "./api";
import type { StyleLabel, StyleReel, StyleTag } from "./api";
import { styleNicheWord } from "./format";
import { ownWords } from "./ownWords";

/**
 * Fashion & GRWM: turns one Reel's tags into
 *  - "why it worked" lines (what the Reel does + how common that is among peers), and
 *  - a beginner shot plan to make your own version.
 * Pure functions, fixed rules (no AI): the AI only described the video; these rules decide what to say.
 */

export function styleLabelText(label: StyleLabel): string | null {
  switch (label) {
    case "breakout":
      return "Breakout";
    case "above_usual":
      return "Above their usual";
    case "new":
      return "Too new to judge";
    default:
      return null;
  }
}

/** "8.5× their usual" or "4.0× followers": the fairer of the two numbers for this creator. */
export function styleReachLine(r: { own_x: number | null; reach_x: number | null }): string | null {
  const fmt = (x: number) => `${x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-US")}×`;
  // A creator whose usual Reels get almost no views makes "N× their usual" explode into the thousands; past 50× the
  // followers comparison is the more believable and more useful number.
  if (r.own_x != null && r.own_x >= 50 && r.reach_x != null) return `${fmt(r.reach_x)} their followers`;
  if (r.own_x != null && r.own_x >= 1.5) return `${fmt(r.own_x)} their usual views`;
  if (r.reach_x != null) return `${fmt(r.reach_x)} their followers`;
  if (r.own_x != null) return `${fmt(r.own_x)} their usual views`;
  return null;
}

const tag = (r: Pick<StyleReel, "tags">, key: string): StyleTag | undefined => r.tags.find((t) => t.key === key);
const val = (r: Pick<StyleReel, "tags">, key: string) => tag(r, key)?.value ?? null;

export interface WhyLine {
  group: "Opening" | "Sound" | "Look" | "Text & caption" | "Format";
  text: string;
  /** e.g. "7 of 32 GRWM Reels do this" — null when it's too common to be telling. */
  share: string | null;
}

const share = (t: StyleTag | undefined, nicheWord: string) =>
  t && t.total > 0 ? `${t.same_n} of ${t.total} ${nicheWord} Reels do this` : null;

/** What this Reel does, in plain words, most telling first. */
export function styleWhyLines(r: Pick<StyleReel, "tags" | "niche" | "first_3s_text" | "audio_name">): WhyLine[] {
  const w = styleNicheWord(r.niche);
  const out: WhyLine[] = [];
  const hook = tag(r, "hook_type");
  if (hook) out.push({ group: "Opening", text: `Opens with: ${hook.value_label.toLowerCase()}`, share: share(hook, w) });
  const face = tag(r, "face_first_second");
  if (face) out.push({ group: "Opening", text: face.value === "true" ? "Face on screen in the first second" : "No face in the first second: the outfit or product leads", share: share(face, w) });
  if (r.first_3s_text) out.push({ group: "Opening", text: `Text in the first 3 seconds: "${r.first_3s_text}"`, share: null });
  const fmt = tag(r, "format");
  if (fmt && fmt.value !== "other") out.push({ group: "Format", text: fmt.value_label, share: share(fmt, w) });
  const audio = tag(r, "audio_type");
  // The song name only makes sense when the sound is music, not when the creator is talking over it.
  const songSound = audio && (audio.value === "trending_audio" || audio.value === "music_only");
  if (audio) out.push({ group: "Sound", text: audio.value_label + (songSound && r.audio_name ? `: ${r.audio_name}` : ""), share: share(audio, w) });
  const pacing = tag(r, "pacing");
  if (pacing) out.push({ group: "Look", text: pacing.value_label, share: share(pacing, w) });
  const setting = tag(r, "setting");
  const light = tag(r, "lighting");
  if (setting || light) out.push({ group: "Look", text: [setting?.value_label, light?.value_label].filter(Boolean).join(" · "), share: null });
  const shot = tag(r, "shot_type");
  if (shot) out.push({ group: "Look", text: `Camera: ${shot.value_label.toLowerCase()}`, share: share(shot, w) });
  const aesthetic = tag(r, "aesthetic");
  if (aesthetic) out.push({ group: "Look", text: aesthetic.value_label, share: share(aesthetic, w) });
  const text = tag(r, "text_style");
  if (text && text.value !== "none") out.push({ group: "Text & caption", text: `On-screen text: ${text.value_label.toLowerCase()}`, share: share(text, w) });
  const cta = tag(r, "cta");
  if (cta && cta.value !== "none") out.push({ group: "Text & caption", text: `Asks viewers to: ${cta.value_label.toLowerCase()}`, share: share(cta, w) });
  return out;
}

export interface StyleStep {
  id: string;
  title: string;
  detail: string;
  /** Fill-in-the-blank line for the creator's own version (deep-watch plans). */
  fill?: string;
}
export interface StyleStage {
  id: "setup" | "opening" | "film" | "edit" | "post" | "deliver";
  title: string;
  steps: StyleStep[];
}

/** A beginner plan to make your own version of this Reel. */
export function buildStylePlan(r: Pick<StyleReel, "tags" | "niche" | "first_3s_text" | "audio_name" | "duration_sec" | "hashtags">): StyleStage[] {
  const setting = val(r, "setting");
  const light = val(r, "lighting");
  const shot = val(r, "shot_type");
  const hook = val(r, "hook_type");
  const face = val(r, "face_first_second");
  const format = val(r, "format");
  const audio = val(r, "audio_type");
  const pacing = val(r, "pacing");
  const text = val(r, "text_style");
  const cta = val(r, "cta");
  const products = val(r, "products_named") === "true";
  const price = val(r, "price_shown") === "true";
  const fit = r.niche === "fitness";

  const setupSteps: StyleStep[] = [];
  const where: Record<string, string> = {
    bedroom: "Shoot in your bedroom. Clear the background so only a wall, a mirror or a neat shelf shows.",
    mirror: "Shoot in front of a full-length mirror. Wipe it clean first: smudges show on camera.",
    vanity_bathroom: "Shoot at your vanity or bathroom mirror, with products lined up neatly in frame.",
    outdoor_street: "Shoot outside on a quiet street or terrace, with the light coming from in front of you.",
    store_trial_room: "Shoot in a trial room or store, keeping other shoppers out of frame.",
    event: "Shoot at the event or venue, before the crowd fills in.",
    ...(fit && {
      gym: "Shoot at your gym at a quiet hour, so you're not waiting for equipment or filming strangers.",
      home: "Shoot at home: a clear floor, a mat or a few weights is enough.",
      outdoor: "Shoot outside (a park, terrace or ground) in the morning or evening light.",
      car: "Sit in your parked car, phone on the dashboard: quiet and well lit for talking.",
      studio: "Sit at a desk or plain wall with the phone at eye level, like a mini podcast.",
      mixed: "Mix 2–3 places: training clips at the gym, plus one talking shot somewhere quiet.",
    }),
  };
  setupSteps.push({ id: "setup:place", title: "Pick your spot", detail: where[setting ?? ""] ?? (fit ? "Your usual gym is enough. Go at a quiet hour." : "Pick a clean, uncluttered corner. A plain wall works best.") });
  const lights: Record<string, string> = {
    daylight_window: "Face a window in the daytime. Soft daylight on your face and outfit is what most of these Reels use.",
    ring_light: "Put a ring light straight in front of you, at eye level.",
    warm_lamp: "Use a warm lamp beside you for a cozy, evening feel. Keep it in front, never behind you.",
    golden_hour: "Shoot in the hour before sunset for warm, soft outdoor light.",
    harsh_overhead: "Avoid the ceiling light alone: turn on a lamp or face a window to soften shadows.",
  };
  setupSteps.push({ id: "setup:light", title: "Light", detail: lights[light ?? ""] ?? "Face a window in the daytime for soft, even light." });
  const cams: Record<string, string> = {
    tripod_full_body: "Phone on a tripod or a stack of books, about 3 steps back, so your full outfit fits head to toe.",
    mirror_selfie: "Film the mirror with the phone in your hand, at chest height, so the outfit shows.",
    front_camera: "Use the front camera at arm's length, at eye level.",
    closeups: "Plan close-ups: hold the phone near the product or detail, then step back for the full look.",
    pov: "Film from your own point of view, phone at chest height, hands in frame.",
    mixed: "Mix shots: one full-length on a tripod, plus 2–3 close-ups of details.",
    ...(fit && {
      tripod_wide: "Phone on a tripod or a water bottle stand, 3–4 steps away, so your whole body and the lift fit.",
      mirror: "Film yourself in the gym mirror, phone at chest height.",
      cinematic_broll: "Film short clips from low and side angles: hands on the bar, chalk, a slow rep, walking in.",
      mixed: "Mix a wide tripod shot of the lift with 2–3 close-ups (hands, face, feet).",
    }),
  };
  setupSteps.push({ id: "setup:camera", title: "Camera", detail: cams[shot ?? ""] ?? "Phone on a tripod at chest height, vertical (9:16), with your full look in frame." });

  const opening: StyleStep[] = [];
  const hooks: Record<string, string> = {
    transition_reveal: "Start in your 'before' look, then cut to the final look on the beat (a snap, a jump or a hand over the lens works).",
    result_first: "Show the final look in the first second, then show how you got there.",
    product_closeup: "Open on a close-up of the hero item (shoes, bag, fabric), then pull back to the full look.",
    talking_to_camera: "Look into the lens and say one line about what's coming, within the first 2 seconds.",
    relatable_moment: "Open on a relatable moment ('when you have nothing to wear…') before the look.",
    question: "Put a question on screen in the first second ('Which one would you wear?').",
    bold_text_claim: "Put a bold line on screen in the first second ('3 outfits from 1 kurta').",
    problem: "Show the problem first (a messy wardrobe, a bare face), then the fix.",
    ...(fit && {
      quote: "Put one short line on screen in the first second: a quote or belief, under 10 words.",
      bold_claim: "Open with a bold line, said or on screen ('Motivation is a lie').",
      question: "Ask the viewer something in the first second ('Are you ready for next year?').",
      confession: "Open with something honest about you ('I used to hate the mirror').",
      result_first: "Show where you are now first, then where you started.",
      pain_point: "Name the viewer's problem in the first line ('Still stuck where you were last year?').",
      number_list: "Promise a number up front ('3 habits that changed my body').",
      visual_action: "Open on your strongest visual: a heavy lift, a fast rep, a dramatic angle.",
    }),
  };
  opening.push({ id: "opening:hook", title: "First 2 seconds", detail: hooks[hook ?? ""] ?? (fit ? "Open with your strongest line or your strongest lift." : "Show the best moment first: the final look, or the most striking item.") });
  if (face === "true") opening.push({ id: "opening:face", title: "Face early", detail: fit ? "Be on screen in the first second. People follow a person, not a workout." : "Be on screen in the first second. Viewers stay for a person more than for clothes alone." });
  if (r.first_3s_text) opening.push({ id: "opening:text", title: "Opening text idea", detail: `This Reel opened with: "${r.first_3s_text}". Write your own line in the same style.` });

  const film: StyleStep[] = [];
  const formats: Record<string, string> = {
    ootd: "Film one outfit: full look, then 3 close-ups (top, bottom, shoes or accessories).",
    try_on_haul: "Film each item: hold it up, then wear it. Keep each one to 2–4 seconds.",
    outfit_ideas: "Film 3–5 looks in the same spot and frame, so the cuts feel smooth.",
    one_item_styled: "Pick one hero item and style it 3 ways. Keep the frame the same for each.",
    transition: "Film the 'before' and 'after' from exactly the same spot, so the switch looks magical.",
    grwm_talking: "Film your routine in order while talking. Keep each step short and say one tip per step.",
    grwm_silent: "Film your routine in order, step by step. No talking needed; music and text carry it.",
    makeup_tutorial: "Film each makeup step close to the face, in good light, one product at a time.",
    skincare_routine: "Film each product being used, in order, with its name on screen.",
    before_after: "Film the 'before' first, then the 'after' from the same angle and light.",
    review: "Show the product, use it on camera, then give a clear verdict.",
    ...(fit && {
      talking_head: "Sit or stand facing the camera and say your script in one take. Short sentences, one idea each.",
      voiceover_broll: "Film 5–8 short gym clips first. Then record your words as a voiceover over them.",
      text_over_broll: "Film 4–6 short training clips. You'll put your words on screen as text, no talking needed.",
      journey_story: "Find an old photo or clip of where you started, then film today's version of the same thing.",
      workout_demo: "Film each exercise from the side, full body in frame, 2–3 clean reps each.",
      pov_relatable: "Act out one relatable gym moment, then the punchline. Keep it under 10 seconds.",
      day_in_life: "Film short clips through your day (meal, training, rest), 2–3 seconds each.",
      podcast_clip: "Sit at a desk, phone at eye level, and answer one question in under 30 seconds.",
    }),
  };
  film.push({ id: "film:format", title: "What to film", detail: formats[format ?? ""] ?? (fit ? "Film 4–6 short training clips, each 2–3 seconds." : "Film the look in 4–6 short clips: full look first, then details.") });
  film.push({ id: "film:extra", title: "Extra clips", detail: "Film every clip a second time. Spare clips make editing much easier." });

  const edit: StyleStep[] = [];
  const paces: Record<string, string> = {
    fast: "Cut on the beat: change the clip every 0.5–1 second.",
    medium: "Change the clip every 1–2 seconds.",
    slow: "Let each clip run 2–3 seconds. Calm music suits this.",
    one_take: "Keep it as one continuous take. Trim only the start and end.",
  };
  edit.push({ id: "edit:pace", title: "Pace", detail: paces[pacing ?? ""] ?? "Cut every 1–2 seconds." });
  const sounds: Record<string, string> = {
    trending_audio: r.audio_name ? `Use a trending audio. This Reel used "${r.audio_name}". Pick it from Instagram's audio library.` : "Pick a trending audio from Instagram's audio library (look for the ↗ arrow).",
    music_only: "Add background music only, no talking. Pick a song from Instagram's audio library.",
    talking: "Talk to the camera. Add auto-captions so people watching on mute can follow.",
    voiceover: "Record a voiceover after filming, with short sentences and one tip per clip.",
    asmr_natural: "Keep the natural sound (fabric, makeup, packaging). Record in a quiet room.",
    gym_natural: "Keep the real gym sound: the clank of weights works as the soundtrack.",
  };
  edit.push({ id: "edit:sound", title: "Sound", detail: sounds[audio ?? ""] ?? "Add a trending audio from Instagram's library." });
  const texts: Record<string, string> = {
    big_title: "Add one big title at the top in the first second, and keep it short (under 6 words).",
    item_labels: products || price ? `Label each item on screen${price ? " with its price" : ""}, as this Reel does.` : "Label each item on screen (top, bottom, shoes).",
    tips_list: "Number each step or tip on screen (1, 2, 3…).",
    subtitles: "Turn on auto-captions for everything you say.",
    quote_card: "Put your line on screen in big, simple text, one sentence per clip.",
  };
  if (text && text !== "none") edit.push({ id: "edit:text", title: "Text on screen", detail: texts[text] ?? "Add short text on screen." });
  const len = r.duration_sec ? Math.round(r.duration_sec) : null;
  edit.push({ id: "edit:length", title: "Length", detail: len ? `Aim for about ${len} seconds, like this Reel.` : "Keep it under 20 seconds." });

  const post: StyleStep[] = [];
  const ctas: Record<string, string> = {
    comment_keyword: "End with 'Comment LINK and I'll send it to you'. Comments push the Reel to more people.",
    save: "End with 'Save this for later'. Saves tell Instagram the Reel is useful.",
    follow: fit ? "End with 'Follow for more'." : "End with 'Follow for more looks'.",
    link_in_bio: "Say the links are in your bio.",
    shop_links: "Add the shopping links in your caption or bio.",
  };
  post.push({ id: "post:cta", title: "Call to action", detail: ctas[cta ?? ""] ?? "End with one clear ask, like 'Save this for later'." });
  const tags = (r.hashtags ?? []).slice(0, 5);
  post.push({
    id: "post:hashtags",
    title: "Hashtags",
    detail: tags.length ? `Use 3–5 niche hashtags. This Reel used: ${tags.map((t) => `#${t}`).join(" ")}` : "Use 3–5 niche hashtags, not generic ones like #reels.",
  });
  post.push({ id: "post:cover", title: "Cover", detail: fit ? "Pick a frame with your opening line on screen as the cover." : "Pick the frame of your final look as the cover, so your grid looks good." });

  return [
    { id: "setup", title: "Set up", steps: setupSteps },
    { id: "opening", title: "The first 2 seconds", steps: opening },
    { id: "film", title: "Film", steps: film },
    { id: "edit", title: "Edit", steps: edit },
    { id: "post", title: "Post", steps: post },
  ];
}

/**
 * The plan from a deep watch: opening, beat-by-beat filming with fill-in blanks, editing, delivery and a
 * before-you-post check. Setup (place and light) still comes from the tags, so it goes first.
 */
export function deepStylePlan(p: DeepPlan, tagPlan: StyleStage[], theirs: string[] = []): StyleStage[] {
  const step = (prefix: string) => (x: { title: string; detail: string }, i: number): StyleStep => ({ id: `${prefix}:${i}`, title: x.title, detail: ownWords(x.detail, theirs) ?? "" });
  const setup = tagPlan.find((s) => s.id === "setup");
  const stages: StyleStage[] = [];
  if (setup) stages.push(setup);
  if (p.opening?.length) stages.push({ id: "opening", title: "The first 3 seconds", steps: p.opening.map(step("dw-open")) });
  if (p.beats?.length)
    stages.push({ id: "film", title: `Film it beat by beat${p.length ? ` (${p.length})` : ""}`,
      steps: p.beats.map((b, i) => {
        const fill = b.fill ? ownWords(b.fill, theirs) : null;
        return { id: `dw-beat:${i}`, title: `${b.t} · ${b.title}`, detail: ownWords(b.detail, theirs) ?? "", ...(fill ? { fill } : {}) };
      }) });
  if (p.delivery?.length) stages.push({ id: "deliver", title: "How to perform it", steps: p.delivery.map(step("dw-deliver")) });
  if (p.edit?.length) stages.push({ id: "edit", title: "Edit it", steps: p.edit.map(step("dw-edit")) });
  if (p.before_post?.length) stages.push({ id: "post", title: "Before you post", steps: p.before_post.map((q, i) => ({ id: `dw-post:${i}`, title: q, detail: "" })) });
  return stages;
}
