import { supabase } from "./supabase";
import { cleanProfile, createLocalStore, getSessionId, profileStore, useLocal } from "./local";
import { unlockPreview } from "./waitlist";

/** The niche picked on the waitlist page. It decides the proof strip, the "Try it" target and the sign-up category. */
export type LandingNiche = "singing" | "guitar" | "fashion" | "grwm" | "fitness" | "other";

export interface NicheOption {
  id: LandingNiche;
  label: string;
  emoji: string;
  /** Saved as the waitlist creator_type (matches CREATOR_CATEGORIES). */
  category: string;
  /** The one line under the headline for this niche. */
  line: string;
  /** What the main button does for this niche. */
  mode: "app" | "early" | "waitlist";
}

export const NICHES: NicheOption[] = [
  { id: "singing", label: "Singing", emoji: "🎤", category: "Singing", line: "Songs to cover this week, with previews, and singing Reels that broke out.", mode: "app" },
  { id: "guitar", label: "Guitar", emoji: "🎸", category: "Guitar / instrument", line: "Songs with riffs that work on Reels, and guitar Reels that broke out.", mode: "app" },
  { id: "fashion", label: "Fashion", emoji: "👗", category: "Fashion / outfits", line: "Outfit Reels that beat their usual, what each one did, and a plan to shoot yours.", mode: "app" },
  { id: "grwm", label: "GRWM", emoji: "💄", category: "Beauty / GRWM", line: "GRWM Reels that broke out, what they do in the first 3 seconds, and a plan to shoot yours.", mode: "app" },
  { id: "fitness", label: "Fitness", emoji: "🏋️", category: "Fitness", line: "Fitness and mindset Reels that broke out, the opening line that hooked people, and a plan to shoot yours.", mode: "app" },
  { id: "other", label: "Something else", emoji: "✨", category: "Something else", line: "We're adding niches by demand. For now, look around or type your handle below.", mode: "waitlist" },
];

export const nicheById = (id: LandingNiche | null | undefined) => NICHES.find((n) => n.id === id) ?? null;

export const landingNicheStore = createLocalStore<LandingNiche | null>("rr_landing_niche", null);
export const useLandingNiche = () => useLocal(landingNicheStore);

export type PageEvent =
  | "hero_view"
  | "niche_tap"
  | "try_click"
  | "early_look_click"
  | "form_start"
  | "form_join"
  | "step2_save"
  | "sticky_click"
  | "early_look_view"
  // The game, the two ways in and what people do next
  | "game_answer"
  | "game_done"
  | "door_click"
  | "taste_vote"
  | "taste_done"
  | "handle_search"
  | "handle_result"
  | "pick_open"
  | "picks_rating"
  | "line_use"
  | "script_ready"
  // Creators worth learning from
  | "creator_open"
  | "creator_follow"
  | "creators_all"
  // The "What you can take" card
  | "part_open"
  | "breakdown_open"
  | "line_save"
  | "make_mine"
  // Writing a script
  | "flow_step"
  | "flow_script"
  | "flow_resize"
  | "flow_save" | "named_search" | "named_open"
  // The first look, for kinds of Reels we don't study yet
  | "look_shown" | "look_line" | "look_keep" | "look_report" | "look_rewrite" | "look_next"
  // Ideas kept for later
  | "idea_save" | "idea_script";

/** Fire-and-forget funnel event. No personal data: a random device id, the event and a small label. */
export function logEvent(event: PageEvent, props?: Record<string, string | number | boolean>) {
  if (typeof window === "undefined") return;
  void supabase
    .rpc("log_page_event", { p_session_id: getSessionId(), p_event: event, p_props: props ?? null, p_path: window.location.pathname })
    .then(
      () => undefined,
      () => undefined,
    );
}

/** Opens the free app: music niches go to onboarding (singer vs guitarist pre-set), fashion / GRWM / fitness straight to their feed. */
export function openFreeApp(niche: LandingNiche): "/start" | "/style" {
  unlockPreview();
  browseAllStore.set(false);
  // The niche picked on the landing page wins over whatever this phone picked before (e.g. Fitness last week -> Singing now).
  if (niche !== "other") startAnswersStore.set({ ...startAnswersStore.get(), niche });
  if (niche === "fashion" || niche === "grwm" || niche === "fitness") {
    landingNicheStore.set(niche);
    return "/style";
  }
  if (niche === "guitar") {
    const p = profileStore.get();
    profileStore.set(cleanProfile({ ...(p ?? {}), instrument: "guitar" }));
  }
  return "/start";
}

/** True while they look at every niche at once (/browse). Picking one niche ends it. */
export const browseAllStore = createLocalStore<boolean>("rr_browse_all", false);

/** "I don't post Reels yet": opens the app on every niche, with the quick questions already answered so nothing asks again. */
export function startBrowsing(): "/browse" {
  unlockPreview();
  const answers = startAnswersStore.get();
  if (!answers.done) startAnswersStore.set({ ...answers, size: answers.size ?? "new", goal: answers.goal ?? "ideas", done: true });
  const p = profileStore.get() ?? {};
  if (p.followers == null) profileStore.set(cleanProfile({ ...p, followers: 50 }));
  browseAllStore.set(true);
  return "/browse";
}

/** Opens one niche's Reels from the bar on top. Returns the page they are on. */
export function openNiche(niche: AppNiche): "/style" | "/feed" {
  openFreeApp(niche);
  startAnswersStore.set({ ...startAnswersStore.get(), done: true });
  if (isStyleNiche(niche)) return "/style";
  const p = profileStore.get() ?? {};
  if (niche === "singing" && p.instrument === "guitar") profileStore.set(cleanProfile({ ...p, instrument: undefined }));
  return "/feed";
}

/** The music feed needs a genre. People who skipped the questions get the first one we have Reels for. */
export function fillGenre(first: string | undefined): void {
  const p = profileStore.get() ?? {};
  if (first && !p.genre) profileStore.set(cleanProfile({ ...p, genre: first }));
}

/** Answers to the 3 quick questions on the app's first screen (/start). */
export interface StartAnswers {
  niche?: "singing" | "guitar" | "fashion" | "grwm" | "fitness";
  size?: "new" | "under1k" | "1k10k" | "10kplus";
  goal?: "ideas" | "views" | "shooting";
  done?: boolean;
}
export const startAnswersStore = createLocalStore<StartAnswers>("rr_start_answers", {});

export type AppNiche = NonNullable<StartAnswers["niche"]>;

/** The niche the app is in: the first-screen answer, else the profile (guitar / singing), else null. */
export function appNiche(answers: StartAnswers, profile: { genre?: string; instrument?: string } | null): AppNiche | null {
  if (answers.niche) return answers.niche;
  if (profile?.instrument === "guitar") return "guitar";
  if (profile?.genre) return "singing";
  return null;
}

/** Niches whose Discover tab is the /style feed (no songs). */
export const isStyleNiche = (n: string | null | undefined): n is "fashion" | "grwm" | "fitness" => n === "fashion" || n === "grwm" || n === "fitness";

/** Where the Discover tab goes for this niche. */
export function discoverPath(niche: AppNiche | null, hasGenre: boolean): "/style" | "/feed" | "/start" {
  if (isStyleNiche(niche)) return "/style";
  return hasGenre ? "/feed" : "/start";
}
