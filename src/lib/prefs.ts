import { useSyncExternalStore } from "react";
import type { Instrument } from "@/data/mockData";

export type VoiceRange = "low" | "mid" | "high";
export type VoiceGender = "male" | "female";
export type Language = "hindi" | "urdu" | "punjabi" | "mix";
export type Goal = "views" | "followers" | "consistency";

export const VOICE_RANGES: { id: VoiceRange; label: string }[] = [
  { id: "low", label: "Low" },
  { id: "mid", label: "Mid" },
  { id: "high", label: "High" },
];
export const VOICE_GENDERS: { id: VoiceGender; label: string }[] = [
  { id: "male", label: "Male" },
  { id: "female", label: "Female" },
];
export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "hindi", label: "Hindi" },
  { id: "urdu", label: "Urdu" },
  { id: "punjabi", label: "Punjabi" },
  { id: "mix", label: "Mix" },
];
export const GOALS: { id: Goal; emoji: string; label: string }[] = [
  { id: "views", emoji: "👀", label: "Get more Views" },
  { id: "followers", emoji: "📈", label: "Grow Followers" },
  { id: "consistency", emoji: "🗓️", label: "Post Consistently" },
];
export const SUGGESTED_ARTISTS = ["Arijit", "Atif", "KK", "Shreya", "Jubin"] as const;
export const MAX_ARTISTS = 12;

export interface UserPrefs {
  voiceRange: VoiceRange | null;
  voiceGender: VoiceGender | null;
  instrument: Instrument | null;
  language: Language | null;
  goal: Goal | null;
  artists: string[];
  onboardingSkipped: boolean;
  onboardingCompleted: boolean;
}

/** localStorage key named in the product brief. */
export const PREFS_KEY = "swarpulse_user_prefs";

export const DEFAULT_PREFS: UserPrefs = {
  voiceRange: null,
  voiceGender: null,
  instrument: null,
  language: null,
  goal: null,
  artists: [],
  onboardingSkipped: false,
  onboardingCompleted: false,
};

// ── Pure rules ───────────────────────────────────────────────
export const needsOnboarding = (p: UserPrefs) => !p.onboardingCompleted && !p.onboardingSkipped;

/** Where the Niche screen's main button goes next. */
export function nextStep(p: UserPrefs, benchmarkDone: boolean): "/onboarding" | "/benchmark" | "/feed" {
  if (needsOnboarding(p)) return "/onboarding";
  return benchmarkDone ? "/feed" : "/benchmark";
}

export function normalizeArtist(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, 40);
}

/** Adds a typed artist name, ignoring blanks and case-insensitive duplicates. */
export function addArtist(list: string[], name: string): string[] {
  const clean = normalizeArtist(name);
  if (!clean || list.length >= MAX_ARTISTS) return list;
  if (list.some((a) => a.toLowerCase() === clean.toLowerCase())) return list;
  return [...list, clean];
}

export function toggleArtist(list: string[], name: string): string[] {
  const key = name.toLowerCase();
  return list.some((a) => a.toLowerCase() === key) ? list.filter((a) => a.toLowerCase() !== key) : addArtist(list, name);
}

// ── Store (same pattern as store.ts: server snapshot = defaults) ──
let prefs: UserPrefs = DEFAULT_PREFS;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) prefs = { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<UserPrefs>) };
  } catch {
    prefs = DEFAULT_PREFS;
  }
}

export function getPrefs(): UserPrefs {
  load();
  return prefs;
}

function setPrefs(update: (p: UserPrefs) => UserPrefs) {
  load();
  prefs = update(prefs);
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // storage full or blocked — keep in-memory prefs
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useUserPrefs(): UserPrefs {
  return useSyncExternalStore(subscribe, getPrefs, () => DEFAULT_PREFS);
}

export const prefActions = {
  set: (patch: Partial<UserPrefs>) => setPrefs((p) => ({ ...p, ...patch })),
  toggleArtist: (name: string) => setPrefs((p) => ({ ...p, artists: toggleArtist(p.artists, name) })),
  addArtist: (name: string) => setPrefs((p) => ({ ...p, artists: addArtist(p.artists, name) })),
  completeOnboarding: () => setPrefs((p) => ({ ...p, onboardingCompleted: true, onboardingSkipped: false })),
  skipOnboarding: () => setPrefs((p) => ({ ...p, onboardingSkipped: true })),
};
