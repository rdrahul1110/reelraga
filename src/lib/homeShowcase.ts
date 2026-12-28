import { queryOptions } from "@tanstack/react-query";
import { supabase } from "./supabase";
import type { AppNiche } from "./landing";

/** Live numbers and covers for the homepage. The words of each example live here; every count comes from the RPC. */
export interface ShowReel {
  video_id: string;
  handle: string;
  thumb: string | null;
  views: number;
  followers: number | null;
  posted_at: string | null;
}
export interface HomeShowcase {
  reels: Record<string, ShowReel>;
  /** Views of every Reel in the example account, oldest first. */
  account: number[] | null;
  trending: Partial<Record<AppNiche, ShowReel[]>> | null;
  songs: { title: string; start_sec: number; end_sec: number }[];
}
export const homeShowcaseQuery = queryOptions({
  queryKey: ["home-showcase"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("get_home_showcase");
    if (error) throw new Error(error.message);
    return data as HomeShowcase;
  },
  staleTime: 10 * 60_000,
});

/** The moving wall, one list per column. */
export const WALL = [
  ["4059550796428810453", "4048497728256603512", "4047524533271144214", "4042069577851826061"],
  ["4051117498287152069", "4041821307258124265", "4060358523162008465", "4049635028689686611"],
  ["4053445066296125947", "4051069862123103890", "4056140894590793834", "4056149359355464850"],
];
export const WATCHED_REEL = "4045817522791186716";
export const RESULT_REELS = ["4059550796428810453", "4037465697991883233", "4042069577851826061"];
export const ACCOUNT = "_ankit.chaudharyy";

export interface Moment {
  sec: number;
  title: string;
  text: string;
}
/** What Quick watch and Deep watch saved for that Reel, shortened. */
export const REEL_SEC = 27;
export const QUICK: Moment[] = [
  { sec: 0, title: "It opens with an excuse we all use", text: "“Aaj mann nahi kar raha, kal se karunga.”" },
  { sec: 2, title: "Dark pop-ups show the inner fight", text: "A sword and hooded figures appear above the runner." },
  { sec: 17, title: "It ends on courage", text: "Take the first step, even when you are scared." },
];
export const DEEP: Moment[] = [
  { sec: 0, title: "The excuse", text: "“Har din sochta hai kal shuru karunga.” Running on an empty street, text on screen." },
  { sec: 4, title: "What it costs you", text: "“Har kal aaj ka afsos banta ja raha hai.” The voice becomes the inner voice." },
  { sec: 10, title: "One year later", text: "“Wahi purana tu, wahi bahane, wahi adhure sapne.” A direct question to the viewer." },
  { sec: 16, title: "The first step", text: "“Darte hue bhi pehla kadam rakh de.” The music builds." },
  { sec: 24, title: "The sprint", text: "No words. The beat drops as the runner sprints away." },
];
export const CAPTIONS: { sec: number; text: string }[] = [
  { sec: 0, text: "“Har din sochta hai kal shuru karunga.”" },
  { sec: 4, text: "“Har kal aaj ka afsos banta ja raha hai.”" },
  { sec: 10, text: "“Ek saal baad tu kya dekhega?”" },
  { sec: 16, text: "“Darte hue bhi pehla kadam rakh de.”" },
  { sec: 24, text: "The beat drops" },
];
export const LOOK = ["One road run", "Black and white start", "Voice added later", "3 changes in 5 seconds"];

/** First lines made from the example account's three best Reels. A pair is [what to fill in, an example]. */
export const HOOKS: { id: string; parts: (string | [string, string])[] }[] = [
  { id: "4059029606669018601", parts: ["A ", ["person", "singer"], " who ", ["does this", "apologises"], " before ", ["the real thing", "the first note"], " returns home hungry."] },
  { id: "4057590540639502311", parts: [["A famous person", "Newton"], "’s ", ["made-up number", "5th"], " law: ", ["your truth", "a Reel in drafts gets zero views"], "."] },
  { id: "4056149359355464850", parts: ["Stop ", ["what you keep doing", "saving Reels"], ", you know you can ", ["do more", "make one"], "."] },
];

export const PARTS = ["The excuse", "What it costs you", "One year later", "The first step"];
export const LONG_STARTS = [0, 2, 10, 17];
/** The shorter version leaves out the third part. */
export const SHORT_STARTS = [0, 2, 10, 10];
export interface ExampleScript {
  niche: string;
  hinglish: string[];
  english: string[];
  shots: { size: string; text: string }[];
}
export const SCRIPTS: ExampleScript[] = [
  {
    niche: "Fitness",
    hinglish: ["“Aaj bahut thak gaye, Monday se pakka.”", "“Har Monday ek naya bahana le aata hai.”", "“Ek saal baad wahi shoes, wahi excuse.”", "“Aaj bas das minute. Kal khud ho jayega.”"],
    english: ["“Too tired today. Monday for sure.”", "“Every Monday brings a new excuse.”", "“A year later: same shoes, same excuse.”", "“Just ten minutes today. Tomorrow gets easier.”"],
    shots: [
      { size: "full", text: "Run towards the camera, phone at chest height." },
      { size: "full", text: "Same run, filmed from the side." },
      { size: "hands_only", text: "Close-up of clean, unused shoes." },
      { size: "wide", text: "Run away from the camera when the beat drops." },
    ],
  },
  {
    niche: "Singing",
    hinglish: ["“Meri awaaz achhi nahi hai, baad mein post karenge.”", "“Drafts mein chaalis gaane pade hain.”", "“Ek saal baad bhi wahi drafts, zero Reels.”", "“Aaj ek line gaao. Bas ek.”"],
    english: ["“My voice isn’t good enough. I’ll post later.”", "“There are forty songs in my drafts.”", "“A year later: same drafts, zero Reels.”", "“Sing one line today. Just one.”"],
    shots: [
      { size: "close", text: "Face close to the camera, by a window." },
      { size: "hands_only", text: "Scroll through your drafts." },
      { size: "hands_only", text: "Phone lying face down on a table." },
      { size: "medium", text: "Look up and sing one line." },
    ],
  },
  {
    niche: "Fashion",
    hinglish: ["“Mere paas pehenne ko kuch nahi hai.”", "“Aur cupboard band bhi nahi hota.”", "“Ek saal baad bhi wahi do kurte.”", "“Aaj ek purana piece, naye tareeke se.”"],
    english: ["“I have nothing to wear.”", "“And the cupboard won’t even close.”", "“A year later: the same two kurtas.”", "“One old piece today, worn a new way.”"],
    shots: [
      { size: "full", text: "Stand in front of a full cupboard." },
      { size: "waist", text: "Try to close the cupboard door." },
      { size: "hands_only", text: "Hold up the same two kurtas." },
      { size: "full", text: "Cut to the finished look. Turn and smile." },
    ],
  },
];

export const HOME_FAQ = [
  { q: "What do I get when I type my handle?", a: "Your best Reels, why they worked, and 3 ideas to film next. The ideas take about a minute." },
  { q: "Do I need to log in or share my password?", a: "No. We only read what anyone can see: your followers, captions and views. It works for Creator, Business and personal accounts. Personal ones take longer, about a minute." },
  { q: "What if I don’t post Reels yet?", a: "Tap “I don’t post Reels yet”, look through Reels from every niche, and make your own version of one you like." },
  { q: "Is it free?", a: "Early access is free. Later there will be a paid plan with extra features." },
  { q: "Can it guarantee my Reel goes viral?", a: "No tool can promise that. We show you what has worked, so every Reel you post is a better bet." },
];

/** Index of the last start that has been reached; -1 before the first. */
export const reached = (starts: number[], now: number): number => starts.reduce((at, s, i) => (now >= s ? i : at), -1);

/** The entry at a place, kept inside the list. */
export function at<T>(list: readonly T[], i: number): T {
  return list[Math.min(Math.max(i, 0), list.length - 1)] as T;
}

export function median(list: number[]): number {
  const s = [...list].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length === 0 ? 0 : s.length % 2 ? at(s, m) : (at(s, m - 1) + at(s, m)) / 2;
}
