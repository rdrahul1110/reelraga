import { useSyncExternalStore } from "react";

/**
 * Tiny localStorage stores. The server snapshot is always the fallback, so
 * server HTML and the first client render match.
 */
export interface LocalStore<T> {
  get: () => T;
  set: (value: T) => void;
  update: (fn: (prev: T) => T) => void;
  subscribe: (cb: () => void) => () => void;
  fallback: T;
}

export function createLocalStore<T>(key: string, fallback: T): LocalStore<T> {
  const listeners = new Set<() => void>();
  let lastRaw: string | null | undefined;
  let lastValue: T = fallback;

  const get = (): T => {
    if (typeof window === "undefined") return fallback;
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      return lastValue;
    }
    if (raw === lastRaw) return lastValue;
    lastRaw = raw;
    try {
      lastValue = raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      lastValue = fallback;
    }
    return lastValue;
  };
  const set = (value: T) => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: keep the value for this visit only.
      lastRaw = JSON.stringify(value);
      lastValue = value;
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) cb();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  };
  return { get, set, update: (fn) => set(fn(get())), subscribe, fallback };
}

export function useLocal<T>(store: LocalStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, () => store.fallback);
}

// ---- Profile -------------------------------------------------------------

export type TimeWindow = 7 | 30 | 90;
export type Setup = "phone" | "mic";
export type Voice = "female" | "male";
export type Instrument = "none" | "guitar" | "harmonium" | "keys";
export type FilmSpot = "bedroom" | "home" | "outdoors" | "car" | "studio";

export interface Profile {
  genre?: string;
  sub_style?: string;
  time_window?: TimeWindow;
  followers?: number;
  /** True when followers is their real number. Missing when it only stands for a size like "1K–10K". */
  followers_exact?: boolean;
  usual_views?: number;
  setup?: Setup;
  voice?: Voice;
  instrument?: Instrument;
  can_film_at?: FilmSpot[];
  talks_to_camera?: "yes" | "no";
}

export const profileStore = createLocalStore<Profile | null>("rr_profile", null);
export const useProfile = () => useLocal(profileStore);

/** Drops keys the user skipped, so they never reach the RPCs. */
export function cleanProfile(p: { [K in keyof Profile]?: Profile[K] | undefined | null }): Profile {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === "number" && !Number.isFinite(v)) continue;
    out[k] = v;
  }
  return out as Profile;
}

export function getSessionId(): string {
  const KEY = "rr_session";
  try {
    const existing = window.localStorage.getItem(KEY);
    if (existing) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/** The p_profile JSON for the RPCs. */
export function profilePayload(profile: Profile | null, sessionId: string, limit?: number): Record<string, unknown> {
  const { followers_exact: _exact, ...base } = cleanProfile(profile ?? {});
  return {
    ...base,
    time_window: base.time_window ?? 30,
    session_id: sessionId,
    ...(limit ? { limit } : {}),
  };
}

// ---- Things remembered on this device ------------------------------------

export interface SavedReel {
  video_id: string;
  handle: string;
  thumbnail_url: string | null;
  reach_x: number | null;
  link: string;
  /** "style" = fashion, GRWM or fitness. Missing = a music Reel. */
  page?: "style";
}
export const savedStore = createLocalStore<SavedReel[]>("rr_saved", []);

export interface Attempt {
  video_id: string;
  date: string;
  handle: string;
  thumbnail_url: string | null;
}
export const attemptsStore = createLocalStore<Attempt[]>("rr_attempts", []);

export interface Checkin {
  views: number;
  hook?: string;
  date: string;
}
export const checkinsStore = createLocalStore<Record<string, Checkin>>("rr_checkins", {});

export interface PlanPick {
  niche_label: string;
  hook: { key: string; title: string; how: string };
  twist?: { title: string; action: string };
  basics: { label: string; action: string; proof: string }[];
  target?: { breakout_views: number; text: string };
  posting_window?: string;
  hook_titles: string[];
  saved_at: string;
}
export const planPickStore = createLocalStore<PlanPick | null>("rr_plan", null);

export interface PlanReel {
  video_id: string;
  handle: string;
  thumbnail_url: string | null;
  reach_x: number | null;
  tip?: string;
}
export const planReelsStore = createLocalStore<PlanReel[]>("rr_plan_reels", []);

/** Ticked checklist rows, per list ("ready", "try:<video id>"). */
export const checksStore = createLocalStore<Record<string, string[]>>("rr_checks", {});
export function toggleCheck(list: string, id: string) {
  checksStore.update((prev) => {
    const cur = prev[list] ?? [];
    return { ...prev, [list]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] };
  });
}

// ---- Shot plan -----------------------------------------------------------

/** One step the user added from a Reel's shot plan (kept for a future master plan). */
export interface ShotStep {
  key: string; // `${video_id}:${card}:${step id}`
  video_id: string;
  handle: string;
  song: string | null;
  card: string;
  text: string;
  role: "singer" | "guitarist";
  added_at: string;
}
export const shotStepsStore = createLocalStore<ShotStep[]>("rr_shot_steps", []);
export function toggleShotStep(step: Omit<ShotStep, "added_at">) {
  shotStepsStore.update((list) =>
    list.some((s) => s.key === step.key) ? list.filter((s) => s.key !== step.key) : [...list, { ...step, added_at: new Date().toISOString() }],
  );
}

/** Choices made on the master plan (which song, and each "Pick one"). */
export const masterStore = createLocalStore<{ song_video?: string; choices: Record<string, string> }>("rr_master", { choices: {} });

/** Which app the creator edits in (for the editing kit). null = not chosen yet. */
export const editAppStore = createLocalStore<"instagram" | "edits" | null>("rr_edit_app", null);

/** "Make it mine" profile: how the creator films (asked once, editable). */
export const mineProfileStore = createLocalStore<import("./api").MineProfile | null>("rr_mine_profile", null);
/** Last personalised version per Reel, so it's still there when they come back. */
export const mineResultsStore = createLocalStore<Record<string, { answers: Record<string, string>; result: import("./api").MineResult; at: string }>>("rr_mine_results", {});

/** Last written script per Reel (with the answers that made it). */
export const scriptResultsStore = createLocalStore<Record<string, { answers: Record<string, string>; result: import("./api").ScriptResult; at: string; board?: import("./shotList").ShotBoard; boardFor?: string }>>("rr_script_results", {});

/** Guided shooting checklist: separate from scripts, shot-list responses and preparation ticks. */
export const GUIDED_SHOOT_KEY = "rr_guided_shoot";
export const guidedShootStore = createLocalStore<Record<string, import("./guidedShoot").GuideProgress>>(GUIDED_SHOOT_KEY, {});
