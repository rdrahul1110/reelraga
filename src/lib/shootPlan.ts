import type { ReelDetail } from "@/lib/api";
import type { Profile } from "@/lib/local";

/**
 * A beginner's shot plan for re-making a Reel, built only from that Reel's tags
 * and the user's own profile. Pure functions: no numbers are invented here.
 */
export type Role = "singer" | "guitarist";
export type CardKey = "song" | "setup" | "shots" | "text" | "post";

export interface PlanStep {
  id: string;
  text: string;
  why?: string;
}
export interface PlanCard {
  key: CardKey;
  title: string;
  minutes: number;
  steps: PlanStep[];
}
export interface ShotBeat {
  id: string;
  time: string;
  title: string;
  show: string;
  tip: string;
}
export interface ShootPlanData {
  role: Role;
  cards: PlanCard[];
  shots: ShotBeat[];
}

/**
 * What the person does comes first: a singer gets a singing plan even when the Reel has a guitar in it, and a guitarist a guitar plan.
 * Only when we don't know (or a singer opened a Reel with no singing) do the Reel's own tags decide.
 */
export const roleForReel = (d: Pick<ReelDetail, "how_it_was_made">, niche?: string | null): Role => {
  if (niche === "guitar") return "guitarist";
  const voice = d.how_it_was_made?.voice ?? "";
  if (niche === "singing" && voice && !/\bno (voice|vocals?|singing)\b|^(none|n\/a|instrumental)/i.test(voice)) return "singer";
  return (d.how_it_was_made?.instrument ?? "").includes("guitar") ? "guitarist" : "singer";
};

const reasonValue = (d: ReelDetail, field: string): string | null => {
  const r = (d.reasons ?? []).find((x) => x.field === field) as { value?: string | null } | undefined;
  return r?.value ?? null;
};

const sec = (n: number | null | undefined) => (n == null ? null : Math.max(1, Math.round(n)));

function lightStep(lighting: string | null | undefined): PlanStep {
  const l = lighting ?? "";
  if (l.includes("warm") || l.includes("dim") || l.includes("fairy"))
    return {
      id: "light",
      text: "Switch off the tube light. Put one warm lamp or fairy lights beside you, a little in front, so half your face glows.",
      why: "This Reel uses soft, warm light. It feels intimate and hides a plain room.",
    };
  if (l.includes("natural") || l.includes("day") || l.includes("window"))
    return {
      id: "light",
      text: "Film in the day. Sit facing a window so the light falls on your face, never with the window behind you.",
      why: "This Reel uses daylight. Facing the window keeps your face bright and clear.",
    };
  if (l.includes("ring") || l.includes("bright") || l.includes("even"))
    return {
      id: "light",
      text: "Light your face evenly from the front: a ring light, or a window in front of you. Avoid light from above only.",
      why: "This Reel is evenly lit, so every expression is easy to see.",
    };
  return {
    id: "light",
    text: "Face your main light (a window or lamp). Switch off the overhead tube light so there are no shadows under your eyes.",
    why: "Light from the front is the easiest way to look good on a phone camera.",
  };
}

function backgroundStep(setting: string | null | undefined, spots: string[] | undefined): PlanStep {
  const s = setting ?? "";
  const outdoor = s.includes("outdoor") || s.includes("terrace") || s.includes("street");
  if (outdoor && (!spots || spots.includes("outdoors")))
    return { id: "background", text: "Find a quiet spot outside with an open background: a terrace, a park bench or a wall with plants.", why: "This Reel is shot outdoors; open space makes it feel fresh." };
  return {
    id: "background",
    text: "Sit 1–2 steps away from a clean wall or a tidy corner. Remove clutter behind you; one plant, a guitar on a stand or a poster is enough.",
    why: "A simple background keeps the eyes on you. You don't need a studio.",
  };
}

export function buildShootPlan(d: ReelDetail, profile: Profile | null, role: Role): ShootPlanData {
  const made = d.how_it_was_made;
  const beats = d.beats?.beats ?? [];
  const hook = beats.find((b) => b.beat === "hook");
  const peak = beats.find((b) => b.beat === "peak");
  const ending = beats.find((b) => b.beat === "ending");
  const hookType = reasonValue(d, "hook_type");
  const loop = reasonValue(d, "loop_ending");
  const faceValue = reasonValue(d, "face_visible");
  const guitar = role === "guitarist";
  const song = d.song ? `“${d.song}”` : "your song";
  const dur = sec(d.duration_sec);
  const target = dur ? `${dur} seconds` : "30–45 seconds";
  const instrumentIntro = hookType === "instrument_intro" || /intro|voice in at ~[2-9]/i.test(hook?.what ?? "");
  const hasMic = profile?.setup === "mic";

  // 1. Song & part
  const songSteps: PlanStep[] = [
    {
      id: "part",
      text: instrumentIntro
        ? `Pick the most famous part of ${song} and start with 2–3 seconds of the tune before you come in.`
        : `Pick the most famous line of ${song} (usually the chorus) and start singing it straight away, from the first second.`,
      why: "People decide in the first 3 seconds; a line they already know makes them stay.",
    },
    { id: "length", text: `Keep the whole Reel to about ${target}. Cut verses you don't need.`, why: "This Reel's length. Short Reels get watched to the end more often." },
    guitar
      ? { id: "practice", text: "Play the part 5 times along with the original. Simplify the chords if needed; a clean simple strum beats a messy hard one.", why: "Mistakes on camera are the main reason beginners re-record." }
      : { id: "practice", text: "Sing the part 5 times along with the original. Mark where you breathe so you don't run out of air on the high line.", why: "Practising the exact part makes the take feel relaxed." },
  ];
  if (guitar) songSteps.push({ id: "tune", text: "Tune your guitar with a tuner app right before recording.", why: "Phone mics make an out-of-tune guitar sound worse." });
  else songSteps.push({ id: "warmup", text: "Warm up for 2 minutes: hum, then sing a few lines softly before the real take.", why: "Your first take is usually your tightest voice." });

  // 2. Setup
  const setupSteps: PlanStep[] = [
    backgroundStep(made?.setting, profile?.can_film_at),
    lightStep(made?.lighting),
    guitar
      ? { id: "frame", text: "Phone vertical, about 1.5 arm-lengths away, at chest height. Frame from your head to just below the guitar body, so both your face and the fretboard show.", why: "Guitar viewers want to see your hands as much as your face." }
      : { id: "frame", text: "Phone vertical, at eye level, about one arm-length away. Leave a little space above your head. Use the back camera if someone can help; it's sharper.", why: "Eye level looks natural; below the chin looks unflattering." },
    { id: "stand", text: "Prop the phone on a stand, or a stack of books with the phone leaning on a cup. Never hold it in your hand.", why: "A steady frame looks far more professional." },
    hasMic
      ? { id: "sound", text: guitar ? "Place the mic between your mouth and the guitar's sound hole, about a hand-width from each." : "Keep the mic a hand-width from your mouth, slightly to one side.", why: "Balanced sound makes the cover feel finished." }
      : { id: "sound", text: guitar ? "Use a quiet room with curtains or a bed nearby (they soak up echo). Keep the phone close enough to catch both voice and guitar." : "Use a quiet room with curtains or a bed nearby (they soak up echo). Wired earphones with a mic, held near your mouth, sound better than the phone mic.", why: "Bad sound makes people scroll even if the singing is good." },
  ];
  if (faceValue === "not_visible") setupSteps.push({ id: "face", text: "Optional: keep your face out of frame (show hands, a guitar or a lit corner). The voice carries it.", why: "This Reel works without showing a face; good if you feel camera-shy." });

  // 3. Second-by-second shots
  const hookEnd = sec(hook?.to_sec) ?? 3;
  const peakAt = peak?.sec != null ? sec(peak.sec) : peak?.position_pct != null && dur ? Math.round((peak.position_pct / 100) * dur) : null;
  const shots: ShotBeat[] = [
    {
      id: "shot-hook",
      time: `0–${hookEnd}s`,
      title: "The hook",
      show: made?.first_3s_text
        ? `Start ${instrumentIntro ? "with the tune" : "singing"} immediately, with one big text line on screen (this Reel used “${made.first_3s_text}”).`
        : `Start ${instrumentIntro ? "with 2–3 seconds of the tune" : "on the famous line"} from the very first frame. No “hi guys”, no silence.`,
      tip: guitar ? "Have your fingers already on the first chord when you press record." : "Look into the lens, not at the screen, for the first line.",
    },
    {
      id: "shot-peak",
      time: peakAt ? `around ${peakAt}s` : "middle",
      title: "The standout moment",
      show: peak?.what ? `Plan one moment that lifts the Reel. Here it was: ${peak.what.charAt(0).toLowerCase()}${peak.what.slice(1)}.` : "Plan one moment that lifts the Reel: the high note, a smile, a pause before the chorus.",
      tip: guitar ? "A small fill, slide or strum change here makes guitarists rewatch." : "Give the high line a little more feeling; it's what people share.",
    },
    {
      id: "shot-end",
      time: dur ? `last 3s (to ${dur}s)` : "last 3s",
      title: "The ending",
      show: loop === "abrupt_cut" || /mid-line|flows back/i.test(ending?.what ?? "")
        ? "Stop mid-line, so the Reel loops back to the start and people watch it twice."
        : "Finish the line cleanly and hold still for one second before you stop.",
      tip: "Record 2–3 extra seconds at both ends; you'll trim them later.",
    },
  ];

  // 4. Text & caption
  const textStyle = made?.text_style ?? "";
  const textSteps: PlanStep[] = [
    textStyle.includes("lyric")
      ? { id: "lyrics", text: "Add the lyrics on screen, line by line, timed to your singing (CapCut's auto-captions or Instagram's captions sticker do this).", why: "Many people watch with sound off; lyrics also help them sing along." }
      : textStyle.includes("title")
        ? { id: "title", text: "Add the song name as a small title at the top for the first few seconds.", why: "Helps people recognise the song instantly." }
        : { id: "lyrics", text: "Add one short text line on screen in the first 3 seconds (the song name or a feeling).", why: "Text gives a reason to stop scrolling before the voice comes in." },
    {
      id: "hookline",
      text: made?.first_3s_text ? `Opening text idea: write the first lyric line in big letters, like this Reel's “${made.first_3s_text}”.` : "Opening text idea: write the first lyric line, or a short feeling like “for the ones who miss someone”.",
      why: "One short line, big and in the middle of the screen, is easiest to read.",
    },
    { id: "caption", text: `Caption: one line about the song or a feeling, then credit the original (e.g. “${d.song ?? "Song"}${d.original_artist ? ` – ${d.original_artist}` : ""} cover”), then 3–5 relevant hashtags.`, why: "Crediting the song helps people searching for it find you." },
  ];

  // 5. Before you post
  const postSteps: PlanStep[] = [
    { id: "test", text: "Record a 5-second test and play it back with earphones: check sound, light and framing before the full take.", why: "Saves you from discovering a problem after a perfect take." },
    { id: "takes", text: "Record 3 full takes and keep the best one. It's normal not to like the first one.", why: "Even experienced creators rarely post take 1." },
    { id: "cover", text: "Pick a cover frame where your face or guitar is clear and add the song name.", why: "The cover is what people see on your profile grid." },
    { id: "music", text: "Post from Instagram with your original audio; don't add the studio track on top.", why: "Covers with the original recording on top often get muted." },
  ];

  return {
    role,
    shots,
    cards: [
      { key: "song", title: "Song & part", minutes: 15, steps: songSteps },
      { key: "setup", title: "Setup", minutes: 10, steps: setupSteps },
      { key: "shots", title: "Second-by-second shots", minutes: 15, steps: [] },
      { key: "text", title: "Text & caption", minutes: 10, steps: textSteps },
      { key: "post", title: "Before you post", minutes: 5, steps: postSteps },
    ],
  };
}
