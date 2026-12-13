import type { ReelDetail } from "@/lib/api";

/**
 * Editing kit: how to do this Reel's edit steps in the app the creator uses.
 * Built only from public information about each app (Dec 2026):
 * - Instagram's text styles: Classic, Modern, Neon, Typewriter, Strong (+ Meme, Elegant,
 *   Directional, Literature); Classic and Strong add a background box.
 * - Edits: auto captions in 15 languages incl. Hindi; "Lyrics" under Captions works from an added
 *   music track; Enhance cleans noise and levels volume; Fade; "Check copyright" on iPhone.
 * Exact taps can differ by app version, so steps say what to look for, not invented menu names.
 */
export type EditApp = "instagram" | "edits";

export const EDIT_APPS: { key: EditApp; name: string; note: string }[] = [
  { key: "instagram", name: "Instagram", note: "The editor inside Instagram" },
  { key: "edits", name: "Edits", note: "Instagram's separate editing app" },
];

export interface KitStep {
  id: string;
  title: string;
  /** What to do, in plain words. */
  text: string;
  /** Where to find it in the app. */
  how: string;
  why?: string;
  /** Feature only on some phones. */
  note?: string;
}

const reasonValue = (d: ReelDetail, field: string): string | null => {
  const r = (d.reasons ?? []).find((x) => x.field === field) as { value?: string | null } | undefined;
  return r?.value ?? null;
};

type Mood = "emotional" | "upbeat" | "neutral";
function moodOf(d: ReelDetail): Mood {
  const m = `${reasonValue(d, "emotional_angle") ?? ""}`.toLowerCase();
  if (/heart|sad|romant|love|longing|nostalg|devot|soul/.test(m)) return "emotional";
  if (/party|happy|celebr|fun|energ|dance|upbeat/.test(m)) return "upbeat";
  return "neutral";
}

export function buildEditKit(d: ReelDetail, app: EditApp): KitStep[] {
  const made = d.how_it_was_made;
  const beats = d.beats?.beats ?? [];
  const hookType = reasonValue(d, "hook_type");
  const hook = beats.find((b) => b.beat === "hook");
  const peak = beats.find((b) => b.beat === "peak");
  const instrumentIntro = hookType === "instrument_intro" || /voice in at ~[2-9]/i.test(hook?.what ?? "");
  const guitar = (made?.instrument ?? "").includes("guitar");
  const textStyle = made?.text_style ?? "";
  const lyrics = textStyle.includes("lyric") || textStyle === "" || textStyle === "none";
  const titleCard = textStyle.includes("title");
  const mood = moodOf(d);
  const warm = /warm|dim|fairy/.test(made?.lighting ?? "");
  const opening = (made?.first_3s_text || d.song || "").trim();
  const ig = app === "instagram";

  const openingStyle = ig
    ? mood === "emotional"
      ? "Typewriter"
      : mood === "upbeat"
        ? "Strong"
        : "Classic"
    : mood === "emotional"
      ? "a typewriter or serif-looking text style"
      : mood === "upbeat"
        ? "a bold, chunky text style"
        : "a clean, simple text style";

  const steps: KitStep[] = [
    {
      id: "trim",
      title: "Trim the start",
      text: instrumentIntro
        ? `Cut everything before the first note, so the Reel opens on ${guitar ? "your hand on the strings" : "the tune"}.`
        : "Cut everything before your first sung word, so the Reel opens on the line people know.",
      how: ig
        ? "Start a new Reel, pick your video, open the editor and drag the left edge of the clip until the first frame is right."
        : "Add your video to a new project, tap the clip on the timeline and drag its left edge until the first frame is right.",
      why: "People decide in the first second whether to keep watching.",
    },
  ];

  if (opening || titleCard) {
    steps.push({
      id: "opening",
      title: "Opening text line",
      text: `Write “${opening || d.song || "the first lyric line"}” big, in the middle of the screen, in ${ig ? `the ${openingStyle} style` : openingStyle}. Show it for the first 3 seconds only.`,
      how: ig
        ? `Tap the text tool (Aa), type the line, then tap the style name at the top until it shows ${openingStyle}. Shorten the text clip on the timeline so it ends at 3 seconds.`
        : "Tap Text, type the line, open the styles and pick one that matches the look above. Drag the end of the text clip on the timeline to 3 seconds.",
      why:
        mood === "emotional"
          ? "A typewriter look suits emotional songs and feels personal."
          : mood === "upbeat"
            ? "Bold text matches an energetic song and is readable at a glance."
            : "One clean line is the easiest thing to read while scrolling.",
    });
  }

  if (lyrics) {
    steps.push(
      ig
        ? {
            id: "lyrics",
            title: "Lyrics on screen",
            text: "Add the chorus lines one at a time, each timed to when you sing it. 4–6 lines is enough for a short Reel.",
            how: "Tap Aa for each line and pick Classic or Strong (both add a background box). Place it in the lower third, then drag each text clip under the line you sing.",
            why: "A background box keeps lyrics readable over a dark or busy video.",
          }
        : {
            id: "lyrics",
            title: "Lyrics on screen",
            text: "Let Edits write the lyrics from your singing, then fix the words it gets wrong.",
            how: "Tap Captions, choose auto captions and set the language to Hindi (or English for English songs). Read every line and correct it; singing is harder to transcribe than speech. Then pick a caption style with a background or outline.",
            why: "Auto captions save most of the typing; checking keeps them accurate.",
            note: "Skip the “Lyrics” option: it writes lyrics from a music track you add, and a studio track on top of your cover can get it muted.",
          },
    );
  }

  steps.push({
    id: "look",
    title: "Look and light",
    text: warm
      ? "Keep the warm look. Don't add a bright or cool filter. If it's too dark, raise brightness a little, not contrast."
      : "Keep colours natural. If your face looks dark, raise brightness a little before trying any filter.",
    how: ig
      ? "In the editor, open the filters or adjust option and change brightness slightly."
      : "Tap the clip, open the adjust options and change brightness slightly. Use filters lightly.",
    why: warm ? "The warm, dim look is part of why this style of Reel feels intimate." : "Natural colour looks more real than heavy filters.",
  });

  steps.push(
    ig
      ? {
          id: "sound",
          title: "Sound",
          text: "Keep your own recorded audio. Don't add the song from Instagram's music library on top.",
          how: "Leave the original audio on; if you added music by mistake, remove it before posting.",
          why: "Covers with the studio recording layered on top are more likely to be muted.",
        }
      : {
          id: "sound",
          title: "Clean up your sound",
          text: "Use Enhance on your clip to cut background noise and even out the volume. Add a short fade at the end if it cuts off harshly.",
          how: "Tap your clip on the timeline and look for Enhance in the audio options; Fade is in the same place.",
          why: "Clear sound makes a home recording feel finished.",
          note: "On iPhone, Edits can check your video for copyright problems before you post; run it once.",
        },
  );

  steps.push({
    id: "cover",
    title: "Cover",
    text: `Pick a frame where your face${guitar ? " and guitar are" : " is"} clear${peak?.sec != null ? ` (around the standout moment, ~${Math.round(peak.sec)}s)` : ""}. Add “${d.song ? `${d.song} · ${guitar ? "guitar cover" : "cover"}` : "the song name"}” in ${ig ? "Strong" : "a bold text style"}.`,
    how: ig ? "On the screen before posting, choose “Edit cover”, slide to the frame and add the text." : "Export to Instagram, then choose the cover on Instagram's posting screen and add the text there.",
    why: "The cover is what people see on your profile grid.",
  });

  return steps;
}
