/** Number and label formatting shared by every screen. */

const trim = (v: number, digits: number) => Number(v.toFixed(digits)).toString();

/** 3,379 · 443K · 1.97M */
export function fmtCount(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  if (n < 10_000) return Math.round(n).toLocaleString("en-US");
  if (n < 999_500) {
    const k = n / 1000;
    return `${k < 100 ? trim(k, 1) : Math.round(k)}K`;
  }
  return `${trim(n / 1_000_000, 2)}M`;
}

/** 1354497 → "13.5 lakh", 70070 → "70,070": how the homepage writes views for creators in India. */
export function fmtLakh(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n >= 100_000 ? `${trim(n / 100_000, 1)} lakh` : Math.round(n).toLocaleString("en-IN");
}

/** 17 → "0:17", 118 → "1:58": a place in a Reel or a song. */
export const fmtClock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

/** 131× · 5.5× (one decimal under 10) */
export function fmtReach(x: number | null | undefined): string {
  if (x == null || !Number.isFinite(x)) return "";
  return `${x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-US")}×`;
}

/** 1851 → "1,851× followers": never a bare "1,851×", so it is clear what it is compared with. */
export const fmtVsFollowers = (x: number | null | undefined) => (x == null || !Number.isFinite(x) ? "" : `${fmtReach(x)} followers`);

const UNITS: [RegExp, number][] = [
  [/^(k|thousand)$/, 1e3],
  [/^(l|lac|lacs|lakh|lakhs)$/, 1e5],
  [/^(m|mn|million)$/, 1e6],
  [/^(cr|crore|crores)$/, 1e7],
];
/** Reads a count the way people type it: "1,200", "1.2K", "1 lakh", "1,00,000". null when it isn't a clear whole number, so we never guess. */
export function parseCount(text: string): number | null {
  const m = /^(\d[\d,\s]*(?:\.\d+)?|\.\d+)\s*([a-z]*)$/.exec(text.trim().toLowerCase().replace(/\s*(views?|followers?)$/, "").replace(/\+$/, ""));
  if (!m) return null;
  const n = Number(m[1]!.replace(/[,\s]/g, ""));
  const unit = m[2] ? UNITS.find(([re]) => re.test(m[2]!))?.[1] : 1;
  if (unit === undefined || !Number.isFinite(n)) return null;
  if (unit === 1 && !Number.isInteger(n)) return null;
  const value = Math.round(n * unit);
  return value <= 1e10 ? value : null;
}
/** "= 1,20,000", shown under a box when what was typed isn't already the plain number. */
export function countHint(text: string): string | null {
  const n = parseCount(text);
  return n === null || /^\d+$/.test(text.trim()) ? null : `= ${n.toLocaleString("en-IN")}`;
}

export const BREAKOUT_REACH = 5;
export const isBreakout = (x: number | null | undefined) => x != null && x >= BREAKOUT_REACH;

/** How a style niche is named in a sentence: "GRWM", "fashion", "fitness". */
export const styleNicheWord = (n: string | null | undefined) => (n === "grwm" ? "GRWM" : n === "fitness" ? "fitness" : "fashion");

export const fmtPct = (rate: number) => `${Math.round(rate * 100)}%`;

const LABELS: Record<string, string> = {
  unplugged_acoustic: "Unplugged / Acoustic",
  sufi_ghazal: "Sufi & Ghazal",
};

/** "bedroom_home" → "Bedroom home"; known lane keys get their proper name. */
export function humanise(key: string | null | undefined): string {
  if (!key) return "—";
  const known = LABELS[key];
  if (known) return known;
  const s = key.replace(/_/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function fmtDuration(sec: number | null | undefined): string {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
}

/** Leading count of an "x of y" proof, e.g. "7 of 10 breakouts" → 7. */
export function proofCount(proof: string): number {
  const m = /^(\d+)\s+of\b/.exec(proof.trim());
  return m?.[1] ? Number(m[1]) : 0;
}

/** Blueprint rows backed by a single Reel ("1 of …") are too thin to show. */
export function strongBasics<T extends { proof: string }>(items: T[]): T[] {
  return items.filter((i) => !/^1\s+of\b/.test(i.proof.trim()));
}

export function topBasics<T extends { proof: string }>(items: T[], n = 3): T[] {
  return [...strongBasics(items)].sort((a, b) => proofCount(b.proof) - proofCount(a.proof)).slice(0, n);
}

/** 54% (a value already on a 0–100 scale, e.g. Instagram's skip rate) */
export const fmtPercent = (n: number | null | undefined) => (n == null || !Number.isFinite(n) ? "—" : `${Math.round(n)}%`);

/** Short verdict word for a Reel's badge. */
export function breakoutLabel(reach: number | null | undefined): "Breakout" | "Not a breakout" | null {
  if (reach == null || !Number.isFinite(reach)) return null;
  return isBreakout(reach) ? "Breakout" : "Not a breakout";
}

/** Reason fields about the sound: voice, song, music, the opening and ending of the audio. */
const AUDIO_FIELDS = new Set([
  "hook_type",
  "loop_ending",
  "emotional_angle",
  "backing",
  "instrument",
  "era",
  "voice",
  "song_fame",
  "song_source",
  "part_played",
  "language",
  "tempo",
]);

/** Which half of "Why it worked" a reason belongs to: what you see, or what you hear. */
export const reasonGroup = (field: string | null | undefined): "visual" | "audio" =>
  field && AUDIO_FIELDS.has(field) ? "audio" : "visual";

/** Singer or guitarist, from the profile the user set up. */
export function songRole(instrument: string | null | undefined): "singer" | "guitarist" {
  return instrument === "guitar" ? "guitarist" : "singer";
}

/** Short movement label for a song row, or null when there is nothing honest to say. */
export function songMoveLabel(move: string | null | undefined, by: number | null | undefined): string | null {
  switch (move) {
    case "new":
      return "New";
    case "up":
      return by && by > 0 ? `↑ ${by}` : "Rising";
    case "down":
      return by && by < 0 ? `↓ ${Math.abs(by)}` : "Falling";
    case "steady":
      return "Steady";
    case "creators":
      return "Not on charts";
    default:
      return null;
  }
}

/** The 1–3 labels that matter for this role: how hard to sing, or what the guitar does. */
export function songFitLabels(
  s: { vocal_difficulty?: string | null; guitar_hook?: string | null; solo_guitar_friendly?: boolean | null; mood?: string | null },
  role: "singer" | "guitarist",
): string[] {
  const out: string[] = [];
  if (role === "guitarist") {
    if (s.guitar_hook === "famous_riff") out.push("Famous riff");
    else if (s.guitar_hook === "solo") out.push("Guitar solo");
    if (s.solo_guitar_friendly) out.push("Works with just a guitar");
  } else {
    const v: Record<string, string> = { easy: "Easy to sing", medium: "Medium to sing", high_range: "Needs a strong voice" };
    if (s.vocal_difficulty && v[s.vocal_difficulty]) out.push(v[s.vocal_difficulty]!);
  }
  if (s.mood) out.push(humanise(s.mood));
  return out.slice(0, 3);
}

/** One plain-English finding from the fashion / GRWM early look, e.g. "11 of 22 end by asking viewers to comment a keyword". */
export function lifestyleFinding(f: { field: string; value: string; n: number; total: number }): string | null {
  const of = `${f.n} of ${f.total}`;
  const v = f.value;
  switch (f.field) {
    case "cta":
      if (v === "comment_keyword") return `${of} ask viewers to comment a word to get the links`;
      if (v === "none") return `${of} have no call to action at all`;
      return `${of} end by asking viewers to ${humanise(v).toLowerCase()}`;
    case "face_first_second":
      return v === "true" ? `${of} show the creator's face in the first second` : `${of} don't show a face in the first second`;
    case "hook_type": {
      const hooks: Record<string, string> = {
        product_closeup: "open on a close-up of the product",
        result_first: "open with the final look first",
        talking_to_camera: "open by talking to the camera",
        transition_reveal: "open with a transition reveal",
        relatable_moment: "open with a relatable moment",
        question: "open with a question",
        bold_text_claim: "open with a bold text claim",
        quote: "open with a quote on screen",
        bold_claim: "open with a bold claim",
        confession: "open with a confession",
        pain_point: "open by naming a pain point",
        number_list: "open with a number list",
        visual_action: "open on a strong visual, no words",
      };
      return `${of} ${hooks[v] ?? `open with ${humanise(v).toLowerCase()}`}`;
    }
    case "audio_type": {
      const a: Record<string, string> = {
        music_only: "use only music, no talking",
        trending_audio: "use a trending audio",
        talking: "are talked through on camera",
        voiceover: "use a voiceover",
        asmr_natural: "use natural, ASMR-style sound",
        gym_natural: "keep the natural gym sound",
      };
      return `${of} ${a[v] ?? `use ${humanise(v).toLowerCase()}`}`;
    }
    case "setting":
      return `${of} are shot in a ${humanise(v).toLowerCase()}`;
    case "format": {
      const f: Record<string, string> = {
        text_over_broll: "are text or a quote over gym footage, no voice",
        voiceover_broll: "are a voiceover over gym footage",
        talking_head: "are talked to the camera",
        journey_story: "tell the creator's own journey",
        workout_demo: "are workout demos",
      };
      return f[v] ? `${of} ${f[v]}` : null;
    }
    case "quote_source": {
      const q: Record<string, string> = {
        own_words: "use the creator's own words",
        famous_quote: "use a famous quote",
        borrowed_audio: "use someone else's speech as the audio",
        none: "have no words at all",
      };
      return q[v] ? `${of} ${q[v]}` : null;
    }
    default:
      return null;
  }
}

/** The one-line "why now" for a Be early song, e.g. "Up 14 places this week · no creator like you has covered it yet". */
export function earlyReason(s: { is_new: boolean; climb: number | null; peer_reels: number }): string {
  const move = s.is_new ? "New on the charts" : s.climb && s.climb > 0 ? `Up ${s.climb} places in a few days` : "Climbing";
  const peers = s.peer_reels === 0 ? "no creator like you has covered it yet" : s.peer_reels === 1 ? "only 1 creator like you has covered it" : `only ${s.peer_reels} creators like you have covered it`;
  return `${move} · ${peers}`;
}

/** "Christmas in 10 days" / "Valentine's Day tomorrow" / "Lohri today". */
export function momentLabel(m: { name: string; days_until: number } | null | undefined): string | null {
  if (!m) return null;
  if (m.days_until <= 0) return `${m.name} today`;
  if (m.days_until === 1) return `${m.name} tomorrow`;
  return `${m.name} in ${m.days_until} days`;
}

/** "Asked by 4 followers" / "Asked by 1 follower". */
export function asksLabel(n: number): string {
  return `Asked by ${n} ${n === 1 ? "follower" : "followers"}`;
}

const PART_WORD: Record<string, string> = { chorus: "the chorus", verse: "a verse", intro: "the intro", bridge: "the bridge" };
const mmss = (n: number) => `${Math.floor(n / 60)}:${String(Math.round(n % 60)).padStart(2, "0")}`;

/**
 * "Best part to sing" for a song: what peers sing most, and where it is in the original.
 * e.g. { line: "Sing the chorus", detail: "1:56–2:20 in the original · 5 of 5 creators sing this part" }.
 */
export function bestPartLine(h: {
  start_sec: number | null;
  end_sec: number | null;
  part: string | null;
  peers: { total: number; chorus: number; verse: number; intro: number } | null;
} | null | undefined): { line: string; detail: string | null } | null {
  if (!h) return null;
  const p = h.peers;
  let peerPart: string | null = null;
  let peerN = 0;
  if (p && p.total > 0) {
    const best = (["chorus", "verse", "intro"] as const).map((k) => [k, p[k]] as const).sort((a, b) => b[1] - a[1])[0]!;
    if (best[1] > 0) {
      peerPart = best[0];
      peerN = best[1];
    }
  }
  const part = h.part ?? peerPart;
  if (!part) return null;
  const bits: string[] = [];
  if (h.start_sec != null && h.end_sec != null && (h.part === part || !peerPart)) bits.push(`${mmss(h.start_sec)}–${mmss(h.end_sec)} in the original`);
  if (peerPart === part && p) bits.push(`${peerN} of ${p.total} ${p.total === 1 ? "creator sings" : "creators sing"} this part`);
  return { line: `Sing ${PART_WORD[part] ?? part}`, detail: bits.length ? bits.join(" · ") : null };
}

const HUMOUR: Record<string, string> = {
  self_roast: "Roasts herself", exaggeration: "Exaggeration", sarcasm: "Sarcasm", character_voice: "Character voices",
  deadpan: "Deadpan", relatable_struggle: "Relatable struggle", absurd: "Absurd", none: "No humour",
};
/** Plain label for a deep-watch humour style key. */
export const humourLabel = (k: string) => HUMOUR[k] ?? k.replace(/_/g, " ");
/** "0:30" from seconds. */
export const clockFromSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** Checklist answers come as keys like "starts_mid_action"; show them as plain words. */
/** Analysis values that carry no information ("none", "0", "n/a", "no talking"...): the deep/quick watch card hides them. */
export const isBlankAnswer = (v: unknown): boolean => {
  if (v == null) return true;
  const s = String(v).trim().toLowerCase().replace(/[.!]+$/, "");
  if (!s) return true;
  return /^(none|no|nil|null|n\/?a|na|nothing|zero|0|-|–|unsure|not sure|unknown|not visible|not applicable|not shown|not present|no[ _-]?(talking|speech|text|words|reveal|cta|call[ _-]to[ _-]action|music|sound|product|products|one|outfit|change)s?)$/.test(s);
};
/** A sentence that only says "there is no speech / no talking" (e.g. the language line on a music-only Reel). */
export const saysNoSpeech = (v: unknown): boolean => /^(there is )?(no|zero) (speech|talking|spoken words|dialogue|voice)/i.test(String(v ?? "").trim());

export const answerLabel = (a: string) => (/^[a-z0-9]+(_[a-z0-9]+)+$/.test(a) ? a.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : a);

const MINE_LABELS: Record<string, string> = {
  face_talking: "Face + talking", voiceover: "Voiceover only", text_only: "Text on screen only",
  bedroom: "Bedroom", mirror: "Mirror", gym: "Gym", outdoors: "Outdoors", car: "Parked car", kitchen: "Kitchen", office_desk: "Desk",
  phone_only: "Phone only", tripod: "Tripod", ring_light: "Ring light", mic: "Mic",
  hindi: "Mostly Hindi", hinglish: "Hinglish", english: "Mostly English",
  funny: "Funny", calm: "Calm", bold: "Bold", relatable: "Relatable", expert: "Expert",
  he: "He (raha hoon)", she: "She (rahi hoon)",
  "15_min": "15 min", "1_hour": "1 hour", half_day: "Half a day",
};
/** Plain label for a "Make it mine" profile chip. */
export const mineLabel = (k: string) => MINE_LABELS[k] ?? k.replace(/_/g, " ");
/** "~12 words · 4s" for a beat line. */
export const beatBudgetLine = (words: number, seconds?: number) => `${words} word${words === 1 ? "" : "s"}${seconds ? ` · ${seconds}s` : ""}`;

/** "0:07" for a second count inside a Reel. */
export const reelClock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** Words in a script beat and how many fit its time at a given pace. */
export function beatWordFit(lines: { text: string; pause_after: number }[], seconds: number, wps: number) {
  const words = lines.reduce((n, l) => n + l.text.split(/\s+/).filter(Boolean).length, 0);
  const pauses = lines.reduce((n, l) => n + (l.pause_after || 0), 0);
  return { words, max: Math.max(3, Math.round((seconds - pauses) * wps * 1.1)) };
}
/** Plain names for the editor's scores. */
export const SCRIPT_SCORE_LABELS: Record<string, string> = { hook: "Hook", specific: "Specific", spoken: "Sounds natural", one_point: "One clear point", ask: "Clear ask" };

const DAY_MS = 86_400_000;
/** India has one time zone and no daylight saving, so a fixed shift gives its calendar day. */
const indiaDay = (ms: number) => Math.floor((ms + 5.5 * 3_600_000) / DAY_MS);
/** A Reel counts as fresh for its first week. */
export const FRESH_DAYS = 7;

/** Age of a Reel in India's calendar days: "Posted today" · "Yesterday" · "4 days ago" · "2 weeks ago" · "3 months ago". */
export function reelAge(iso: string | null | undefined, now = Date.now()): { days: number; label: string; fresh: boolean } | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return null;
  const days = Math.max(0, indiaDay(now) - indiaDay(t));
  const ago = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
  const label =
    days === 0 ? "Posted today"
    : days === 1 ? "Yesterday"
    : days < 14 ? ago(days, "day")
    : days < 30 ? ago(Math.floor(days / 7), "week")
    : days < 365 ? ago(Math.min(11, Math.floor(days / 30)), "month")
    : ago(Math.floor(days / 365), "year");
  return { days, label, fresh: days <= FRESH_DAYS };
}
