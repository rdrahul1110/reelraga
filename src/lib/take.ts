import type { Beat, Reason, ReelDetail } from "@/lib/api";
import { humanise } from "@/lib/format";
import type { WhyLine } from "@/lib/stylePlan";

/** One part of a Reel in plain words, before it gets its icon. */
export interface TakePart {
  id: "song" | "start" | "look" | "sound" | "end" | "twist" | "format" | "text" | "more";
  label: string;
  short: string;
  early?: boolean;
  lines: { text: string; note?: string | null | undefined; early?: boolean }[];
}

/** "Shot Distance: wide" → "Wide shot". The backend sends some reasons as "Field: value". */
export function plainReason(sentence: string): string {
  const m = /^(Shot Distance|Face Visible|Twist): (.+)$/i.exec(sentence.trim());
  if (!m) return sentence;
  const v = m[2]!.replace(/_/g, " ");
  const kind = m[1]!.toLowerCase();
  if (kind === "shot distance") return humanise(`${v} shot`);
  if (kind === "face visible") return `Face ${v} visible`;
  return humanise(v);
}

/** Screen text often arrives with its own quote marks. */
export const bareQuote = (s: string) => s.replace(/^[\s"“”]+|[\s"“”]+$/g, "");

const isEarly = (r: Reason) => Boolean(r.confidence) && r.confidence !== "strong";
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

const START = ["hook_type", "first_vocal"];
const LOOK = ["shot_distance", "face_visible", "setting", "lighting", "text_style", "lyric_display", "text_overlay"];
const SOUND = ["emotional_angle", "backing", "instrument", "people_count", "voice"];

/** The strong reasons make the headline; early signs only when there is nothing stronger, and then the row says so. */
function headline(reasons: Reason[]): Pick<TakePart, "short" | "early" | "lines"> | null {
  if (!reasons.length) return null;
  const strong = reasons.filter((r) => !isEarly(r));
  const top = strong.length ? strong : reasons;
  return {
    short: top.map((r, i) => (i ? lower(plainReason(r.sentence)) : plainReason(r.sentence))).join(", "),
    early: !strong.length,
    lines: strong.length ? reasons.filter(isEarly).map((r) => ({ text: plainReason(r.sentence), early: true })) : [],
  };
}

/** "What you can take" for a singing or guitar Reel without parts: only what we already noted about it. */
export function musicTake(d: Pick<ReelDetail, "song" | "reasons" | "beats" | "how_it_was_made">): TakePart[] {
  const reasons = d.reasons ?? [];
  const made = d.how_it_was_made;
  const of = (fields: string[]) => reasons.filter((r) => r.field && fields.includes(r.field));
  const beat = (b: Beat["beat"]) => d.beats?.beats.find((x) => x.beat === b);
  const fact = (label: string, v: string | null | undefined, none?: string) => (v === "none" ? (none ? [{ text: none }] : []) : v ? [{ text: `${label}: ${humanise(v).toLowerCase()}` }] : []);
  const out: TakePart[] = [];

  const era = of(["era"]);
  if (d.song) out.push({ id: "song", label: "The song", short: d.song, lines: era.map((r) => ({ text: plainReason(r.sentence), early: isEarly(r) })) });

  const start = headline(of(START));
  const words = made?.first_3s_text ? bareQuote(made.first_3s_text) : "";
  const hook = beat("hook");
  const hookLines = hook?.what || hook?.vs_niche ? [{ text: hook.what ? humanise(hook.what) : humanise(hook.vs_niche), note: hook.what ? hook.vs_niche : null }] : [];
  if (start || words) out.push({ id: "start", label: "The start", ...(start ?? { short: `Text on screen: “${words}”`, lines: [] }), lines: [...(start?.lines ?? []), ...hookLines] });

  const look = headline(of(LOOK));
  if (look) out.push({ id: "look", label: "The look", ...look, lines: [...look.lines, ...fact("Background", made?.setting), ...fact("Light", made?.lighting), ...fact("Text", made?.text_style)] });

  const sound = headline(of(SOUND));
  const voice = made?.voice?.trim();
  if (sound || voice) {
    const facts = [...fact("Sound", made?.backing, "Voice only"), ...fact("Instrument", made?.instrument)];
    out.push({ id: "sound", label: "The sound", ...(sound ?? { short: voice! }), lines: [...(sound?.lines ?? []), ...(sound && voice ? [{ text: voice }] : []), ...facts] });
  }

  const twist = headline(of(["twist"]));
  if (twist) out.push({ id: "twist", label: "The twist", ...twist });
  const end = headline(of(["loop_ending"]));
  if (end) {
    const vs = beat("ending")?.vs_niche;
    out.push({ id: "end", label: "The ending", ...end, lines: [...end.lines, ...(vs ? [{ text: vs }] : [])] });
  }

  const known = [...START, ...LOOK, ...SOUND, "era", "twist", "loop_ending"];
  const rest = headline(reasons.filter((r) => !r.field || !known.includes(r.field) || (r.field === "era" && !d.song)));
  if (rest) out.push({ id: "more", label: "Also", ...rest });
  return out;
}

const STYLE_ROWS: { group: WhyLine["group"]; id: TakePart["id"]; label: string }[] = [
  { group: "Opening", id: "start", label: "The start" },
  { group: "Format", id: "format", label: "The format" },
  { group: "Sound", id: "sound", label: "The sound" },
  { group: "Look", id: "look", label: "The look" },
  { group: "Text & caption", id: "text", label: "Text and caption" },
];

/** The same list for a fitness, fashion or GRWM Reel without parts: the first line of each group, the rest on tap. */
export function styleTake(why: WhyLine[]): TakePart[] {
  return STYLE_ROWS.flatMap(({ group, id, label }) => {
    const all = why.filter((w) => w.group === group);
    const [first, ...rest] = all;
    if (!first) return [];
    const lines = rest.map((l) => ({ text: l.text, note: l.share }));
    return [{ id, label, short: humanise(first.text.replace(/^Opens with: /, "")), lines: first.share ? [{ text: first.share }, ...lines] : lines }];
  });
}
