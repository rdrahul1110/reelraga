import { useSyncExternalStore } from "react";
import type { Genre, SubStyle, TimeWindow } from "@/data/mockData";
import type { CardFeedback } from "./demandLog";
import type { Benchmark, Niche } from "./discovery";

export interface SavedPlan {
  id: string;
  niche: Niche;
  hookId: string;
  twistId: string;
  savedAt: number;
}

export interface AppState {
  niche: Niche;
  benchmark: Benchmark | null;
  benchmarkSkipped: boolean;
  /** Hook/twist picks per genre. */
  choices: Record<string, { hookId: string; twistId: string }>;
  savedReelIds: string[];
  savedPlans: SavedPlan[];
  /** One-tap feed feedback per Reel id. */
  cardFeedback: Record<string, CardFeedback>;
}

const KEY = "reelraga:v1";

export const DEFAULT_STATE: AppState = {
  niche: { genre: "bollywood", subStyles: ["unplugged", "romantic"], window: "30d" },
  benchmark: null,
  benchmarkSkipped: false,
  choices: {},
  savedReelIds: [],
  savedPlans: [],
  cardFeedback: {},
};

let state: AppState = DEFAULT_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    state = DEFAULT_STATE;
  }
}

export function getState(): AppState {
  load();
  return state;
}

export function setState(update: (s: AppState) => AppState) {
  load();
  state = update(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full or blocked — keep in-memory state
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, () => DEFAULT_STATE);
}

// ── Actions ──────────────────────────────────────────────────
export const actions = {
  setGenre: (genre: Genre) => setState((s) => ({ ...s, niche: { ...s.niche, genre } })),
  setSubStyles: (subStyles: SubStyle[]) => setState((s) => ({ ...s, niche: { ...s.niche, subStyles } })),
  setWindow: (window: TimeWindow) => setState((s) => ({ ...s, niche: { ...s.niche, window } })),
  setNiche: (niche: Niche) => setState((s) => ({ ...s, niche })),
  saveBenchmark: (benchmark: Benchmark) => setState((s) => ({ ...s, benchmark, benchmarkSkipped: false })),
  skipBenchmark: () => setState((s) => ({ ...s, benchmarkSkipped: true })),
  setChoice: (genre: Genre, choice: { hookId: string; twistId: string }) =>
    setState((s) => ({ ...s, choices: { ...s.choices, [genre]: choice } })),
  toggleSavedReel: (id: string) =>
    setState((s) => ({
      ...s,
      savedReelIds: s.savedReelIds.includes(id)
        ? s.savedReelIds.filter((x) => x !== id)
        : [id, ...s.savedReelIds],
    })),
  savePlan: (niche: Niche, hookId: string, twistId: string): boolean => {
    const id = `${niche.genre}|${[...niche.subStyles].sort().join("+")}|${hookId}|${twistId}`;
    const exists = getState().savedPlans.some((p) => p.id === id);
    if (!exists) {
      setState((s) => ({
        ...s,
        savedPlans: [{ id, niche, hookId, twistId, savedAt: Date.now() }, ...s.savedPlans],
      }));
    }
    return !exists;
  },
  /** Toggles a card's feedback; returns the new value (null when cleared). */
  toggleCardFeedback: (id: string, f: CardFeedback): CardFeedback | null => {
    const next = getState().cardFeedback[id] === f ? null : f;
    setState((s) => {
      const rest = { ...s.cardFeedback };
      delete rest[id];
      return { ...s, cardFeedback: next ? { ...rest, [id]: next } : rest };
    });
    return next;
  },
  removePlan: (id: string) => setState((s) => ({ ...s, savedPlans: s.savedPlans.filter((p) => p.id !== id) })),
};
