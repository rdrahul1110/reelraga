import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase";
import { isAppNiche, type PickReel } from "./explore";
import { fmtCount } from "./format";
import type { AppNiche } from "./landing";
import { createLocalStore } from "./local";

/** Something their good Reels have in common: k = what we looked at, v = what it was, n = in how many of them, u = how common it is in the niche (0 to 1). */
export interface CreatorTrait {
  k: string;
  v: string;
  n: number;
  u?: number;
}
export interface Creator {
  handle: string;
  niche: AppNiche;
  followers: number | null;
  /** Reels that did better than normal, and how many of those reached 5x their followers or more. */
  hits: number;
  big: number;
  best_views: number | null;
  best_x: number | null;
  /** Cover of their best Reel. */
  cover: string | null;
  traits: CreatorTrait[];
}
export interface CreatorReel extends PickReel {
  good: boolean;
  posted_at?: string | null;
}
export type CreatorPage = { found: false } | { found: true; niche: AppNiche; creator: Creator; studied: number; reels: CreatorReel[] };

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}
const TEN_MIN = 10 * 60 * 1000;
export const creatorsQuery = (niche: AppNiche, followers: number | null, limit = 12) =>
  queryOptions({ queryKey: ["creators", niche, followers, limit], queryFn: () => rpc<Creator[]>("get_creators", { p_niche: niche, p_followers: followers, p_limit: limit }), staleTime: TEN_MIN });
export const creatorQuery = (handle: string, niche: AppNiche | null) =>
  queryOptions({ queryKey: ["creator", handle, niche], queryFn: () => rpc<CreatorPage>("get_creator", { p_handle: handle, p_niche: niche }), staleTime: TEN_MIN });
export const creatorsLatestQuery = (handles: string[]) =>
  queryOptions({ queryKey: ["creators-latest", ...handles], queryFn: () => rpc<CreatorReel[]>("get_creators_latest", { p_handles: handles }), staleTime: TEN_MIN, enabled: handles.length > 0 });

/* ---------- Following: on this device only, until there is a login ---------- */
export interface Followed {
  handle: string;
  niche: AppNiche;
}
export const followStore = createLocalStore<Followed[]>("rr_followed_creators", []);
export const isFollowed = (list: Followed[], handle: string) => list.some((f) => f.handle === handle);
/** Follows or unfollows. Returns whether they are followed now. */
export function toggleFollow(c: { handle: string; niche: AppNiche }): boolean {
  const list = followStore.get();
  const on = !isFollowed(list, c.handle);
  followStore.set(on ? [{ handle: c.handle, niche: c.niche }, ...list].slice(0, 50) : list.filter((f) => f.handle !== c.handle));
  return on;
}
export const nicheParam = (n: unknown): AppNiche | undefined => (isAppNiche(n) ? n : undefined);

/* ---------- Words ---------- */
/** [short, used in "Known for"; long, used after "3 of 4"]. Order = most useful first. */
const WORDS: Record<string, Record<string, [string, string]>> = {
  format: {
    text_over_broll: ["words over training clips", "put words over training clips"],
    voiceover_broll: ["a voice over training clips", "use a voice over training clips"],
    talking_head: ["talking to the camera", "talk to the camera"],
    journey_story: ["their own journey", "tell their own journey"],
    pov_relatable: ["relatable moments", "show a relatable moment"],
    ootd: ["outfit of the day", "show one outfit"],
    outfit_ideas: ["outfit ideas", "show a few outfit ideas"],
    try_on_haul: ["try-on hauls", "try things on"],
    transition: ["outfit transitions", "switch looks with a transition"],
    grwm_talking: ["getting ready and talking", "talk while getting ready"],
    grwm_silent: ["getting ready without talking", "get ready without talking"],
    before_after: ["before and after", "show a before and after"],
    skincare_routine: ["skincare and haircare routines", "show a routine"],
  },
  playing_style: { lead_solo: ["lead guitar", "play the tune on lead guitar"], strumming: ["strumming", "strum the song"], fingerstyle: ["fingerstyle", "play fingerstyle"] },
  mood: { nostalgia: ["nostalgic songs", "pick a nostalgic song"], romantic: ["love songs", "pick a love song"], heartbreak: ["sad songs", "pick a sad song"], joy: ["happy songs", "pick a happy song"] },
  instrument: { guitar: ["singing with a guitar", "sing with a guitar"], keys: ["singing with keys", "sing with keys"] },
  message_type: {
    mindset_belief: ["mindset messages", "share a mindset message"],
    personal_story: ["personal stories", "tell a personal story"],
    humour: ["humour", "make people laugh"],
    tip_how_to: ["simple tips", "give a simple tip"],
  },
  song_fame: { famous_classic: ["songs everyone knows", "pick a song everyone knows"] },
  hook_type: {
    quote: ["a quote at the start", "open with a quote on screen"],
    bold_claim: ["a bold first line", "open with a bold line"],
    pain_point: ["naming a problem first", "open by naming a problem"],
    confession: ["a confession at the start", "open with a confession"],
    question: ["a question at the start", "open with a question"],
    result_first: ["the final look first", "show the final look first"],
    talking_to_camera: ["talking right away", "start talking right away"],
    relatable_moment: ["a relatable start", "open with a relatable moment"],
    transition_reveal: ["a reveal", "open with a reveal"],
    bold_text_claim: ["a bold line on screen", "open with a bold line on screen"],
    product_closeup: ["a close-up at the start", "open on a close-up"],
  },
  first_vocal: { "0_1s": ["singing from the first second", "start singing in the first second"] },
  starts: { starts_on_hook: ["the best part first", "start on the best part of the song"] },
  framing: { closeup_hands: ["close-ups of the hands", "keep the camera close on the hands"] },
  singers: { duo: ["duets", "sing as a duo"], group: ["group singing", "sing in a group"] },
  era: { retro_pre2000: ["old classics", "pick an old classic"] },
  song_part: { chorus_hook: ["the chorus", "sing the chorus"] },
  part_played: { hook_chorus: ["the chorus", "play the chorus"], full_song_short: ["a short version of the whole song", "play a short version of the whole song"] },
  guitar_backing: { solo_guitar: ["guitar only", "use only the guitar"], backing_track: ["a backing track", "play over a backing track"] },
  length: { under_15: ["Reels under 15 seconds", "are under 15 seconds"], under_30: ["Reels under 30 seconds", "are under 30 seconds"] },
  audio_type: { voiceover: ["a voiceover", "use a voiceover"], talking: ["talking on camera", "talk on camera"], music_only: ["Reels with no talking", "use music and no talking"], trending_audio: ["trending sounds", "use a trending sound"] },
  setting: { home: ["filming at home", "are filmed at home"], outdoor: ["filming outside", "are filmed outside"], gym: ["filming in the gym", "are filmed in the gym"] },
};
const ORDER = Object.keys(WORDS);
/** True but dull: only lead with these when there is nothing better to say. */
const DULL = new Set(["setting", "length", "audio_type", "part_played", "song_part", "guitar_backing"]);
const HOME = new Set(["bedroom", "bedroom_home", "other_home", "home", "mirror", "vanity_bathroom"]);
const OUTSIDE = new Set(["outdoor", "outdoor_street", "outdoor_casual"]);

/** What most of their good Reels share. With several hits it must be in at least 2 of them, and in 60% or more. */
export function sharedTraits(c: Pick<Creator, "hits" | "traits">): { short: string; long: string; n: number; stands: number }[] {
  // Same thing under two names counts once: a mirror and a bedroom are both "home", and under 15 seconds is also under 30.
  const count = new Map<string, number>();
  const usual = new Map<string, number>();
  const add = (k: string, v: string, n: number, u = 0) => {
    count.set(`${k}|${v}`, (count.get(`${k}|${v}`) ?? 0) + n);
    usual.set(`${k}|${v}`, (usual.get(`${k}|${v}`) ?? 0) + u);
  };
  for (const t of c.traits) add(t.k, t.k === "setting" ? (HOME.has(t.v) ? "home" : OUTSIDE.has(t.v) ? "outdoor" : t.v) : t.v, t.n, t.u);
  const short15 = count.get("length|under_15") ?? 0;
  const enough = (n: number) => (c.hits < 2 ? n >= 1 : n >= 2 && n / c.hits >= 0.6);
  if (enough(short15)) count.delete("length|under_30");
  else if (short15) add("length", "under_30", short15);
  return [...count]
    .map(([key, n]) => {
      const [k = "", v = ""] = key.split("|");
      const m = Math.min(n, c.hits);
      return { k, n: m, stands: m / Math.max(c.hits, 1) - (usual.get(key) ?? 0) - (DULL.has(k) ? 1 : 0), words: WORDS[k]?.[v] };
    })
    .filter((x): x is { k: string; n: number; stands: number; words: [string, string] } => Boolean(x.words) && enough(x.n))
    .sort((a, b) => ORDER.indexOf(a.k) - ORDER.indexOf(b.k))
    .map((x) => ({ short: x.words[0], long: x.words[1], n: x.n, stands: x.stands }));
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What sets them apart from others in the niche: "Known for sad songs, duets", or null when nothing repeats. */
export function knownFor(c: Pick<Creator, "hits" | "traits">): string | null {
  const t = sharedTraits(c)
    .sort((a, b) => b.stands - a.stands)
    .slice(0, 2);
  if (!t.length) return null;
  const words = t.map((x) => x.short).join(", ");
  return c.hits >= 2 ? `Known for ${words}` : cap(words);
}
/** Up to three lines for "What keeps working for them". */
export function keepsWorking(c: Pick<Creator, "hits" | "traits">): string[] {
  const t = sharedTraits(c);
  if (c.hits < 2) return t.slice(0, 3).map((x) => cap(x.short));
  return t.slice(0, 3).map((x) => `${x.n === c.hits ? (c.hits === 2 ? "Both" : `All ${c.hits}`) : `${x.n} of ${c.hits}`} ${x.long}`);
}
/** "3 Reels took off", "3 good Reels, 1 took off", or a calmer line when none went far past their followers. */
export function hitLine(c: Pick<Creator, "hits" | "big">): string {
  if (c.big > 0 && c.big < c.hits) return `${c.hits} good Reels, ${c.big} took off`;
  return `${c.hits} Reel${c.hits === 1 ? "" : "s"} ${c.big ? "took off" : "did better than usual"}`;
}
/** The short line in lists: "5,671 followers · 4 good Reels". */
export const sizeLine = (c: Pick<Creator, "followers" | "hits">) => [c.followers != null ? `${fmtCount(c.followers)} followers` : null, `${c.hits} good Reel${c.hits === 1 ? "" : "s"}`].filter(Boolean).join(" · ");

/** The line under the title. It only claims what is true for every creator shown. */
export function whyThese(shown: Pick<Creator, "followers" | "hits">[], mine: number | null | undefined): string {
  const twice = shown.every((c) => c.hits >= 2);
  const close = mine != null && shown.every((c) => c.followers != null && Math.max(c.followers, 50) / Math.max(mine, 50) <= 10 && Math.max(mine, 50) / Math.max(c.followers, 50) <= 10);
  if (close) return twice ? "Close to your size, and it worked more than once" : "Close to your size, with a Reel that did well";
  return twice ? "It worked for them more than once" : "Their Reels did better than usual";
}
