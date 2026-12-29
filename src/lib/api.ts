import type { ShotBoard, VoiceClip } from "@/lib/shotList";
import { queryOptions } from "@tanstack/react-query";
import { getSessionId, profilePayload, type Profile } from "./local";
import { supabase } from "./supabase";

export type Feedback = "love" | "not_my_style" | "cant_sing" | "made_one" | "saved";
export interface Counts {
  love: number;
  made_one: number;
  cant_sing: number;
  saved: number;
}

export interface WelcomeHero {
  video_id: string;
  handle: string;
  followers: number;
  views: number;
  reach_x: number;
  song: string | null;
  link: string;
  thumbnail_url: string | null;
  first_3s_text: string | null;
}

export interface LaneStyle {
  sub_style: string;
  reels: number;
  breakouts: number;
  creators: number;
  ready: boolean;
}
export interface LaneGenre {
  genre: string;
  reels: number;
  breakouts: number;
  creators: number;
  ready: boolean;
  styles: LaneStyle[];
}
export interface LaneOptions {
  genres: LaneGenre[];
}

export interface FeedItem {
  video_id: string;
  handle: string;
  link: string;
  thumbnail_url: string | null;
  posted_at: string | null;
  views: number | null;
  followers: number | null;
  reach_x: number | null;
  is_breakout: boolean;
  too_new_to_judge: boolean;
  still_climbing: boolean;
  /** "artist" = professional artist account: shown with a label, left out of stats. */
  creator_kind?: "artist" | "creator";
  song?: string | null;
  one_line: string | null;
  top_reasons: string[];
  like_you_score: number | null;
  like_you_tags: string[];
  counts: Counts;
  mine: Feedback[];
}
export interface FeedResponse {
  header: {
    niche: { label: string };
    time_window_days: number;
    reels_matching: number;
    breakouts_shown: number;
    creators_shown: number;
    data_as_of: string | null;
    loosened: string[];
    filters_applied: string[];
    honesty: string | null;
  };
  hidden_not_my_style: number;
  items: FeedItem[];
}

/** "Comment X to get Y" style ask found in the caption, speech or on-screen text (plain text check, no AI). */
export interface ReelOffer {
  kind: "comment_to_get" | "dm_to_get" | "link_in_bio" | "comment_question";
  word: string | null;
  gets: string | null;
}

export interface Reason {
  /** Tag the reason comes from, e.g. "text_style" or "hook_type". */
  field?: string | null;
  sentence: string;
  lift: number | null;
  reels_with_trait: number | null;
  creators_with_trait: number | null;
  confidence: "strong" | "early" | null;
  differs_from_creator: boolean;
  for_you: string | null;
}
export interface Beat {
  beat: "hook" | "peak" | "ending";
  label: string;
  what: string | null;
  try?: string | null;
  vs_niche?: string | null;
  from_sec?: number | null;
  to_sec?: number | null;
  sec?: number | null;
  position_pct?: number | null;
}
export interface ReelDetail {
  parts?: ReelParts | null;
  found: boolean;
  video_id?: string;
  handle: string;
  link: string;
  thumbnail_url: string | null;
  song: string | null;
  original_artist: string | null;
  views: number | null;
  followers: number | null;
  reach_x: number | null;
  duration_sec: number | null;
  posted_at: string | null;
  for_you: { this_would_be: string | null; like_you_tags: string[] } | null;
  one_line: string | null;
  reasons: Reason[] | null;
  try_this: string[] | null;
  beats: { status: string; beats: Beat[] } | null;
  observations: { voice: string | null; sound_under_voice: string | null } | null;
  how_it_was_made: {
    voice: string | null;
    backing: string | null;
    setting: string | null;
    lighting: string | null;
    instrument: string | null;
    text_style: string | null;
    first_3s_text: string | null;
  } | null;
  trust: { niche_reels: number; niche_breakout_rate: number } | null;
  /** Hashtags from the Reel's caption, in the order used, without "#". */
  hashtags?: string[] | null;
  /** A 30-second Apple Music preview (or a YouTube video) of the original song, when we found one. */
  song_preview?: { preview_url: string | null; artwork_url: string | null; youtube_id: string | null; apple_url: string | null; hook?: SongHook | null } | null;
  counts: Counts;
  mine: Feedback[];
  offer?: ReelOffer | null;
  /** Deep watch, or the quicker medium watch when there's no deep watch yet (see DeepWatch.source). */
  deep_watch?: DeepWatch | null;
}

export interface PlanReference {
  handle: string;
  link: string;
  reach_x: number | null;
  first_3s_text: string | null;
  like_you: number | null;
  thumbnail_url: string | null;
}
export interface PlanHook {
  key: string;
  title: string;
  how: string;
  proof: string;
  references: PlanReference[];
}
export interface PlanTwist {
  title: string;
  action: string;
  proof: string;
  confidence: "strong" | "early" | null;
}
export interface BlueprintItem {
  field?: string | null;
  label: string;
  action: string;
  proof: string;
}
export interface ShootPlan {
  available: boolean;
  niche: { label: string } | null;
  your_target: { breakout_views: number | null; text: string | null } | null;
  hooks: PlanHook[] | null;
  twists: PlanTwist[] | null;
  blueprint: {
    items: BlueprintItem[] | null;
    hashtags: string[] | null;
    caption_examples: { text: string; handle: string }[] | null;
    posting_window: {
      window: string | null;
      confidence: string | null;
      breakouts_in_window: number | null;
      breakouts_with_time: number | null;
    } | null;
  } | null;
  proofs: { key: string; text: string }[] | null;
  trust: { text: string | null } | null;
  thin_data: boolean | null;
  personalisation_notes: string[] | null;
}

export interface FeedbackResult {
  on: boolean;
  mine: Feedback[];
  counts: Counts;
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  if (data == null) throw new Error("No data came back");
  return data as T;
}

export const heroQuery = queryOptions({
  queryKey: ["hero"],
  queryFn: () => rpc<WelcomeHero>("get_welcome_hero"),
  staleTime: 5 * 60_000,
});

export const lanesQuery = queryOptions({
  queryKey: ["lanes"],
  queryFn: () => rpc<LaneOptions>("get_lane_options"),
  staleTime: 5 * 60_000,
});

/** Fewer guitar (or singing) Reels than this in someone's genre: show the whole genre instead of a nearly empty page. */
const MIN_NICHE_REELS = 8;
export const feedQuery = (profile: Profile | null, niche: "singing" | "guitar") =>
  queryOptions({
    queryKey: ["feed", profile, niche],
    queryFn: async () => {
      const p = profilePayload(profile, getSessionId(), 30);
      const own = await rpc<FeedResponse>("get_discovery_feed", { p_profile: { ...p, music_niche: niche } });
      return own.items.length >= MIN_NICHE_REELS ? own : rpc<FeedResponse>("get_discovery_feed", { p_profile: p });
    },
    enabled: Boolean(profile?.genre),
  });

export const reelQuery = (id: string, profile: Profile | null) =>
  queryOptions({
    queryKey: ["reel", id, profile],
    queryFn: () =>
      rpc<ReelDetail>("get_reel_detail", { p_video_id: id, p_profile: profilePayload(profile, getSessionId()) }),
  });

export const planQuery = (profile: Profile | null) =>
  queryOptions({
    queryKey: ["plan", profile],
    queryFn: () => rpc<ShootPlan>("get_shoot_plan", { p_profile: profilePayload(profile, getSessionId()) }),
    enabled: Boolean(profile?.genre),
  });

export function logFeedback(videoId: string, feedback: Feedback, profile: Profile | null) {
  const session = getSessionId();
  return rpc<FeedbackResult>("log_reel_feedback", {
    p_video_id: videoId,
    p_feedback: feedback,
    p_session_id: session,
    p_profile: profilePayload(profile, session),
  });
}

// ---- Homepage -------------------------------------------------------------

export interface HomeStats {
  reels_tracked: number;
  breakouts: number;
  creators: number;
  small_creator_breakouts: number;
  best_reach_x: number | null;
  lanes_ready: number;
  data_as_of: string | null;
}

export interface WallReel {
  video_id: string;
  handle: string;
  thumbnail_url: string | null;
  reach_x: number | null;
  views: number | null;
  followers: number | null;
  song: string | null;
}

export interface NearSize {
  followers: number;
  breakout_views: number;
  items: WallReel[];
}

export const homeStatsQuery = queryOptions({
  queryKey: ["home-stats"],
  queryFn: () => rpc<HomeStats>("get_home_stats"),
  staleTime: 5 * 60_000,
});

export const wallQuery = queryOptions({
  queryKey: ["breakout-wall"],
  queryFn: () => rpc<WallReel[]>("get_breakout_wall", { p_limit: 24 }),
  staleTime: 5 * 60_000,
});

/** First-screen breakout wall, filtered live by the onboarding answers. */
export type StartNiche = "singing" | "guitar" | "fashion" | "grwm" | "fitness";
export interface StartWallReel {
  video_id: string;
  handle: string;
  thumb: string | null;
  reach_x: number | null;
  views: number | null;
  followers: number | null;
  song: string | null;
  link: string | null;
  niche: StartNiche;
}
export interface StartWall {
  reels: StartWallReel[];
  /** false when there were too few Reels at the chosen size and the size filter was dropped. */
  sized: boolean;
  niche: StartNiche | null;
}
export const startWallQuery = (niche: StartNiche | null, maxFollowers: number | null) =>
  queryOptions({
    queryKey: ["start-wall", niche, maxFollowers],
    queryFn: () => rpc<StartWall>("get_start_wall", { p_niche: niche, p_max_followers: maxFollowers, p_limit: 24 }),
    staleTime: 10 * 60_000,
    placeholderData: (prev) => prev,
  });

export const nearSizeQuery = (followers: number) =>
  queryOptions({
    queryKey: ["near-size", followers],
    queryFn: () => rpc<NearSize>("get_breakouts_near_size", { p_followers: followers, p_limit: 3 }),
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev,
  });

export function voteForLane(genre: string) {
  return rpc<{ genre: string; voted: boolean; votes: number }>("vote_for_lane", {
    p_genre: genre,
    p_session_id: getSessionId(),
  });
}

/** A checked YouTube tutorial for one editing step; start/end are the seconds where the step is shown. */
export interface Tutorial {
  video_id: string;
  title: string | null;
  channel: string | null;
  lang: "hi" | "en";
  start_sec: number;
  end_sec: number | null;
  duration_sec: number | null;
  /** This viewer's vote: 1 helpful, -1 not helpful, null none. */
  my_vote: 1 | -1 | null;
}

export const tutorialsQuery = (app: string | null) =>
  queryOptions({
    queryKey: ["tutorials", app],
    queryFn: () => rpc<Record<string, Tutorial>>("get_tutorials", { p_app: app, p_lang: "hi", p_session_id: getSessionId() }),
    enabled: Boolean(app),
    staleTime: 60 * 60 * 1000,
  });

/** Saves a helpful / not helpful vote on a tutorial (0 removes the vote). */
export const rateTutorial = (app: string, step: string, videoId: string, vote: 1 | -1 | 0) =>
  rpc<{ up: number; down: number; mine: number }>("rate_tutorial", {
    p_app: app,
    p_step_id: step,
    p_video_id: videoId,
    p_session_id: getSessionId(),
    p_vote: vote,
  });

/** The best part of a song to sing: the hook's time in the original video, and what peer creators sing. No lyrics. */
export interface SongHook {
  youtube_id: string | null;
  start_sec: number | null;
  end_sec: number | null;
  part: "chorus" | "verse" | "intro" | "bridge" | null;
  peers: { total: number; chorus: number; verse: number; intro: number } | null;
}

/** One song on the "Songs to cover" screen. Numbers come from get_trending_songs. */
export interface TrendingSong {
  song_key: string;
  title: string;
  singers: string | null;
  film: string | null;
  mood: string | null;
  era: string | null;
  language: string | null;
  vocal_difficulty: "easy" | "medium" | "high_range" | "rap" | null;
  guitar_hook: "famous_riff" | "solo" | "melody_only" | "chords_only" | null;
  solo_guitar_friendly: boolean | null;
  best_rank: number | null;
  on_apple: boolean;
  on_youtube: boolean;
  /** new | steady | up | down | creators (not on a chart) | null (too little history). */
  move: "new" | "steady" | "up" | "down" | "creators" | null;
  move_by: number | null;
  days_on_chart_7d: number;
  peer_reels: number;
  peer_breakouts: number;
  peer_creators: number;
  preview_url: string | null;
  artwork_url: string | null;
  apple_url: string | null;
  youtube_id: string | null;
  hook?: SongHook | null;
  reels: { video_id: string; thumb: string | null; handle: string; breakout: boolean }[];
}

export interface TrendingSongs {
  day: string | null;
  role: "singer" | "guitarist";
  trending: TrendingSong[];
  covering: TrendingSong[];
}

export const trendingSongsQuery = (role: "singer" | "guitarist", limit = 15) =>
  queryOptions({
    queryKey: ["trending-songs", role, limit],
    queryFn: () => rpc<TrendingSongs>("get_trending_songs", { p_role: role, p_limit: limit }),
    staleTime: 30 * 60 * 1000,
  });

export interface EarlyLookReel {
  video_id: string;
  handle: string;
  thumb: string | null;
  views: number | null;
  format: string | null;
  hook_type: string | null;
  audio_type: string | null;
}

export interface EarlyLook {
  niche: "fashion" | "grwm" | "fitness";
  reels_studied: number;
  creators: number;
  findings: { field: string; value: string; n: number; total: number }[];
  reels: EarlyLookReel[];
}

export interface LandingProof {
  kind: "music" | "early_look";
  niche: string;
  reels?: { video_id: string; handle: string; thumb: string | null; reach: number | null; views: number | null }[];
  songs?: { song_key: string; title: string; singers: string | null; preview_url: string | null; artwork_url: string | null; peer_reels: number }[];
  early?: EarlyLook;
}

export const landingProofQuery = (niche: string) =>
  queryOptions({
    queryKey: ["landing-proof", niche],
    queryFn: () => rpc<LandingProof>("get_landing_proof", { p_niche: niche }),
    staleTime: 30 * 60 * 1000,
  });

export const earlyLookQuery = (niche: string) =>
  queryOptions({
    queryKey: ["early-look", niche],
    queryFn: () => rpc<EarlyLook>("get_early_look", { p_niche: niche, p_limit: 6 }),
    staleTime: 30 * 60 * 1000,
  });

/** A song climbing the charts that few or no peer creators have covered yet. */
export interface EarlySong {
  song_key: string;
  title: string;
  singers: string | null;
  film: string | null;
  mood: string | null;
  language: string | null;
  vocal_difficulty: TrendingSong["vocal_difficulty"];
  guitar_hook: TrendingSong["guitar_hook"];
  solo_guitar_friendly: boolean | null;
  best_rank: number;
  /** Places gained against its average on the same chart over the last few days; null when the song is new. */
  climb: number | null;
  is_new: boolean;
  first_seen: string | null;
  days_on_chart_7d: number;
  peer_reels: number;
  moment: { name: string; days_until: number } | null;
  hook?: SongHook | null;
  preview_url: string | null;
  artwork_url: string | null;
  youtube_id: string | null;
}

export interface EarlySongs {
  day: string | null;
  role: "singer" | "guitarist";
  /** Days of chart history in the last week: under 7 means "climbing" is still rough. */
  history_days: number;
  songs: EarlySong[];
}

export const earlySongsQuery = (role: "singer" | "guitarist", limit = 15) =>
  queryOptions({
    queryKey: ["early-songs", role, limit],
    queryFn: () => rpc<EarlySongs>("get_early_songs", { p_role: role, p_limit: limit }),
    staleTime: 30 * 60 * 1000,
  });

/* ---------- Fashion & GRWM ---------- */

export type StyleNiche = "fashion" | "grwm" | "fitness";
/** breakout = 5x+ followers or 3x+ the creator's usual; above_usual = 1.5x+ usual or 2x+ followers; new = under 72 hours old. */
export type StyleLabel = "breakout" | "above_usual" | "new" | null;

export interface StyleFeedReel {
  video_id: string;
  handle: string;
  thumb: string | null;
  posted_at: string | null;
  views: number | null;
  followers: number | null;
  reach_x: number | null;
  own_x: number | null;
  label: StyleLabel;
  /** Pinned by its creator: shown with a tag, not ranked as a breakout (it had longer to collect views). */
  pinned?: boolean;
  format: string | null;
  hook: string | null;
}

export interface StyleFeed {
  niche: StyleNiche;
  reels_studied: number;
  creators: number;
  breakouts: number;
  above_usual: number;
  reels: StyleFeedReel[];
}

export interface StyleTag {
  key: string;
  label: string;
  group: "what" | "hook" | "sound" | "look" | "text";
  value: string;
  value_label: string;
  /** How many Reels in the same niche have the same value, out of total. */
  same_n: number;
  total: number;
}

/** "What you can take": four small parts made once per Reel from its deep or quick watch. They describe the creator's Reel; nothing here is typed by the user. */
export interface ReelParts {
  niche: "fitness" | "fashion" | "grwm" | "music";
  idea: { kind: "gap" | "feeling" | "song"; short: string; think: string | null; says: string; why: string } | null;
  /** Missing when the Reel opens with a film clip or a song instead of the creator's own words. */
  line: { real: string; shape: string; why: string } | null;
  /** How it opens, when there are no words of the creator's own to show. */
  start?: { short: string; why: string } | null;
  /** Only when something moves through steps. */
  steps: { t: string; title: string }[] | null;
  /** Music only: the voice and instruments. */
  sound?: { short: string; items: string[] } | null;
  /** items: camera, light or place, cuts. */
  look: { short: string; items: string[] } | null;
}

export interface StyleReel {
  found: boolean;
  video_id: string;
  niche: StyleNiche;
  handle: string;
  thumb: string | null;
  permalink: string | null;
  caption: string | null;
  hashtags: string[];
  posted_at: string | null;
  duration_sec: number | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  followers: number | null;
  reach_x: number | null;
  own_x: number | null;
  usual_views: number | null;
  label: StyleLabel;
  pinned?: boolean;
  first_3s_text: string | null;
  audio_name: string | null;
  tags: StyleTag[];
  /** True when the Reel uses a licensed song: Instagram won't play those outside its app. */
  licensed_audio?: boolean | null;
  /** Beat-by-beat log from the capture job, when this Reel has one (short on-screen text only). */
  timeline?: { start: number; end: number; beat: string; shot: string | null; text: string | null }[] | null;
  deep_watch?: DeepWatch | null;
  parts?: ReelParts | null;
  offer?: ReelOffer | null;
}

export const styleFeedQuery = (niche: StyleNiche) =>
  queryOptions({
    queryKey: ["style-feed", niche],
    queryFn: () => rpc<StyleFeed>("get_lifestyle_feed", { p_niche: niche, p_limit: 150 }),
    staleTime: 10 * 60 * 1000,
  });

export const styleReelQuery = (id: string) =>
  queryOptions({
    queryKey: ["style-reel", id],
    queryFn: () => rpc<StyleReel>("get_lifestyle_reel", { p_video_id: id }),
    staleTime: 10 * 60 * 1000,
  });

/* ---------- Hooks & captions ---------- */

export type HookKind = "screen" | "caption";
export interface HookTemplate {
  rank: number;
  name: string;
  template: string;
  example_text: string | null;
  example_video_id: string | null;
  example_reach: number | null;
  example_link: string | null;
  example_thumb: string | null;
  uses: number;
  creators: number;
  uses_recent: number;
  median_reach: number | null;
  /** Used by 2+ creators, recently. */
  hot: boolean;
}

export const hookTemplatesQuery = (niche: string, kind: HookKind, limit = 10) =>
  queryOptions({
    queryKey: ["hook-templates", niche, kind, limit],
    queryFn: () => rpc<HookTemplate[]>("get_hook_templates", { p_niche: niche, p_kind: kind, p_limit: limit }),
    staleTime: 30 * 60 * 1000,
  });

export interface RephraseResult {
  options?: string[];
  left?: number;
  error?: string;
  message?: string;
}

/** "Make mine": 3 versions of a template for the creator's song, mood and language. Limited per device per day. */
export async function rephraseHook(args: { niche: string; kind: HookKind; rank: number; song?: string | undefined; mood?: string | undefined; language?: string | undefined }): Promise<RephraseResult> {
  const { data, error } = await supabase.functions.invoke("hook-rephrase", { body: { ...args, session_id: getSessionId() } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    try {
      if (ctx) return (await ctx.json()) as RephraseResult;
    } catch {
      /* fall through */
    }
    return { error: "ai", message: "Couldn't reach the AI. Try again." };
  }
  return data as RephraseResult;
}

export type VoiceProvider = "sarvam" | "gemini";
export type VoiceEnergy = "intense" | "calm" | "fun";
export interface SpeakResult {
  url?: string;
  voice?: string;
  cached?: boolean;
  error?: string;
  message?: string;
}

/** "Hear it": reads a script aloud in a voice that fits the niche, gender and energy. Cached per text; capped per device per day. */
export async function speakScript(args: { text: string; niche: string; gender: "male" | "female"; energy: VoiceEnergy; provider: VoiceProvider }): Promise<SpeakResult> {
  const { data, error } = await supabase.functions.invoke("script-voice", { body: { ...args, no_fallback: true, session_id: getSessionId() } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    try {
      if (ctx) return (await ctx.json()) as SpeakResult;
    } catch {
      /* fall through */
    }
    return { error: "tts", message: "Couldn't load the voice. Try again." };
  }
  return data as SpeakResult;
}

export type ReelHook = HookTemplate & { niche: string; kind: HookKind };
/** Hook / caption patterns this Reel follows (from the nightly template pass). */
export const reelHooksQuery = (videoId: string) =>
  queryOptions({
    queryKey: ["reel-hooks", videoId],
    queryFn: () => rpc<ReelHook[]>("get_reel_hooks", { p_video_id: videoId }),
    staleTime: 30 * 60 * 1000,
  });

/** Which analysis a Reel has, for the small thumbnail badge: "deep" = deep watch, "medium" = quick watch (medium+). */
export type WatchKind = "deep" | "medium";
export const watchBadgesQuery = (ids: string[]) =>
  queryOptions({
    queryKey: ["watch-badges", ids.join(",")],
    queryFn: () => rpc<Record<string, WatchKind>>("get_watch_badges", { p_ids: ids }),
    enabled: ids.length > 0,
    staleTime: 10 * 60 * 1000,
  });

/** Frame-by-frame + word-by-word analysis of one Reel (Gemini at high detail + Sarvam speech numbers). Test rollout. */
export type DeepWatch = {
  /** "deep" = the full analysis; "medium" = the quicker one (cheaper model, lighter video), shown when there's no deep watch yet. */
  source?: "deep" | "medium";
  is_talking?: boolean | null;
  model: string;
  summary: string | null;
  why: { reason: string; moment_t: string; evidence: string }[] | null;
  devices: {
    emoji_sticker_count?: number;
    meme_inserts?: { t: string; what: string; joke: string }[];
    humour_style?: string[];
    language_mix?: { hindi_pct?: number; english_pct?: number; how?: string };
    comic_beats?: { t: string; setup: string; punchline: string }[];
    relatable_moments?: { t: string; what: string }[];
    editing_rhythm?: string;
    persona?: string;
  } | null;
  timeline: { t: string; screen_text: string | null; emojis: string[] | null; meme: string | null; visual: string | null; spoken: string | null; delivery: string | null; sound: string | null }[] | null;
  plan?: DeepPlan | null;
  mine_questions?: { key: string; question: string; example: string }[] | null;
  script_questions?: { key: string; question: string; example: string }[] | null;
  checklist?: { key: string; priority: number; question: string; answer: string; t: string | null; evidence: string | null }[] | null;
  top_moments?: { start_sec?: number; t: string; title: string; notice: string; why: string; try_it: string }[] | null;
  speech: { words: number; words_per_sec: number; english_pct: number; longest_pause?: { at_sec: number; sec: number } } | null;
};

/** Fill-in-the-blanks shoot plan made from a deep watch. */
export type DeepPlan = {
  idea: string;
  length: string;
  opening: { title: string; detail: string }[];
  beats: { t: string; title: string; detail: string; fill: string }[];
  edit: { title: string; detail: string }[];
  delivery: { title: string; detail: string }[];
  before_post: string[];
};

/** The creator's one-time "Make it mine" profile (kept on the device). */
export interface MineProfile {
  on_camera: "face_talking" | "voiceover" | "text_only";
  places: string[];
  gear: string[];
  language: "hindi" | "hinglish" | "english";
  vibe: "funny" | "calm" | "bold" | "relatable" | "expert";
  time: "15_min" | "1_hour" | "half_day";
  /** How they speak in Hindi/Hinglish ("main kar raha hoon" vs "kar rahi hoon"). Optional: older saved profiles don't have it. */
  voice?: "he" | "she";
}
export interface MineResult {
  fit?: { score: number; why: string };
  swaps?: { from: string; to: string }[];
  first_text?: string;
  beats?: { t: string; title: string; do: string; say: string; note: string; seconds?: number }[];
  wps?: number;
  left?: number;
  error?: string;
  message?: string;
}

/** "Make it mine": the creator's own version of a deep-watched Reel's recipe. Limited per device per day. */
export async function makeItMine(args: { video_id: string; profile: MineProfile; answers: Record<string, string> }): Promise<MineResult> {
  const { data, error } = await supabase.functions.invoke("make-it-mine", { body: { ...args, session_id: getSessionId() } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    try {
      if (ctx) return (await ctx.json()) as MineResult;
    } catch {
      /* fall through */
    }
    return { error: "ai", message: "Couldn't reach the AI. Try again." };
  }
  return data as MineResult;
}

/** One spoken line of a written script. */
export interface ScriptLine {
  text: string;
  stress: string[];
  pause_after: number;
  /** Written or edited by the person: kept word for word when the script gets shorter or longer. */
  mine?: boolean;
}
export interface ScriptBeat {
  name: string;
  t0: number;
  t1: number;
  lines: ScriptLine[];
  on_screen: string;
  film: string[];
}
export interface WrittenScript {
  title: string;
  hooks: string[];
  beats: ScriptBeat[];
  /** For Reels without talking: the caption of the post. */
  caption?: string;
}
export interface ScriptResult {
  script?: WrittenScript;
  scores?: { hook: number; specific: number; spoken: number; one_point: number; ask: number } | null;
  fixes?: string[];
  wps?: number;
  total?: number;
  left?: number;
  /** All the opening lines the writer came up with (the 3 best are in script.hooks). */
  hook_options?: { angle: string; angle_label: string; line: string; on_screen: string; picked: boolean; why: string }[];
  error?: string;
  message?: string;
}
export type TweakStyle = "shorter" | "funnier" | "hindi" | "emotional";

async function invokeScript<T extends { error?: string; message?: string }>(body: Record<string, unknown>, fn = "script-writer"): Promise<T> {
  const { data, error } = await supabase.functions.invoke(fn, { body: { ...body, session_id: getSessionId() } });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    try {
      if (ctx) return (await ctx.json()) as T;
    } catch {
      /* fall through */
    }
    return { error: "ai", message: "Couldn't reach the AI. Try again." } as T;
  }
  return data as T;
}

/** Writes a full, timed, word-for-word script from a deep-watched Reel's recipe + the creator's answers. Limited per device per day. */
export const writeScript = (args: { video_id: string; profile: MineProfile; answers: Record<string, string> }) => invokeScript<ScriptResult>(args);

/** Rewrites one beat of a script (shorter / funnier / more Hindi / more emotional). */
export const tweakBeat = (args: { video_id: string; profile: MineProfile; script: WrittenScript; beat: number; style: TweakStyle }) =>
  invokeScript<{ beat?: ScriptBeat; left?: number; error?: string; message?: string }>({ ...args, mode: "tweak" });

/** Turns a written script into takes to film (framing, action, photos, filming order). Free; limited per device per day. */
export const makeShotList = (args: { video_id: string; profile: MineProfile; script: WrittenScript; wps: number }) =>
  invokeScript<Partial<ShotBoard> & { error?: string; message?: string }>(args, "shot-list");

export const SHOT_VOICES = [
  { id: "shubh", label: "Shubh", who: "male" },
  { id: "aditya", label: "Aditya", who: "male" },
  { id: "ritu", label: "Ritu", who: "female" },
  { id: "priya", label: "Priya", who: "female" },
] as const;
export type ShotVoice = (typeof SHOT_VOICES)[number]["id"];
/** Sarvam reads the shots aloud. PAID per character: call only when the creator taps the button, never ahead of time. */
export const makeShotVoice = (args: { video_id: string; speaker: ShotVoice; shots: { n: number; text: string }[] }) =>
  invokeScript<{ clips?: VoiceClip[]; left?: number | null; error?: string; message?: string }>(args, "shot-voice");

/** The mic on iPhones: our server turns a short recording into text in English letters. */
export async function hearRecording(audio: Blob): Promise<{ text: string; why?: "limit" | "silent" | "failed" }> {
  const body = new FormData();
  body.append("audio", audio, "say");
  body.append("session_id", getSessionId());
  const { data, error } = await supabase.functions.invoke("say-it", { body });
  if (error) return { text: "", why: (error as { context?: Response }).context?.status === 429 ? "limit" : "failed" };
  const text = String((data as { text?: string } | null)?.text ?? "").trim();
  return text ? { text } : { text: "", why: "silent" };
}
