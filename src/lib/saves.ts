import { useCallback } from "react";
import { toast } from "sonner";
import { createLocalStore, getSessionId, savedStore, useLocal, type SavedReel } from "./local";
import { supabase } from "./supabase";

/** Everything the Plan tab needs to show a saved fashion, GRWM or fitness Reel. */
export type StyleSave = Pick<SavedReel, "video_id" | "handle" | "thumbnail_url" | "reach_x"> & { link?: string | null };

/**
 * Save or un-save, on this phone at once and in our database behind it. The database row belongs to this phone's id for now.
 * After Google login, the server function claim_my_saves(session id) moves these rows to the person.
 */
export async function setSaved(reel: StyleSave, on: boolean, from: string): Promise<boolean> {
  const before = savedStore.get();
  const rest = before.filter((r) => r.video_id !== reel.video_id);
  savedStore.set(on ? [{ video_id: reel.video_id, handle: reel.handle, thumbnail_url: reel.thumbnail_url, reach_x: reel.reach_x, link: reel.link ?? "", page: "style" }, ...rest] : rest);
  const { error } = await supabase.rpc("set_saved", { p_session_id: getSessionId(), p_video_id: reel.video_id, p_on: on, p_from: from });
  if (!error) return true;
  // Put only this Reel back the way it was: others may have changed meanwhile.
  const was = before.find((r) => r.video_id === reel.video_id);
  savedStore.update((list) => {
    const others = list.filter((r) => r.video_id !== reel.video_id);
    return was ? [was, ...others] : others;
  });
  return false;
}

export function useSave(reel: StyleSave, from: string) {
  const saved = useLocal(savedStore).some((r) => r.video_id === reel.video_id);
  const toggle = useCallback(async () => {
    const on = !savedStore.get().some((r) => r.video_id === reel.video_id);
    toast(on ? "Saved. Find it in Plan" : "Removed from Plan", { id: "save" });
    if (!(await setSaved(reel, on, from))) toast.error("That didn't save. Check your connection and try again.", { id: "save" });
  }, [reel, from]);
  return { saved, toggle };
}

/* ---------- Ideas: the idea under somebody's Reel, in our words, and one question that makes it theirs ---------- */
export interface SavedIdea {
  /** The Reel it came from (its Instagram code or our id). */
  id: string;
  idea: string;
  yours: string;
  handle: string;
  link: string;
  about?: string | undefined;
}
export const savedIdeasStore = createLocalStore<SavedIdea[]>("rr_saved_ideas", []);

/** On this phone at once, and in our database behind it (this phone's id until there is a login). */
export async function setSavedIdea(x: SavedIdea, on: boolean): Promise<boolean> {
  const before = savedIdeasStore.get();
  const rest = before.filter((y) => y.id !== x.id);
  savedIdeasStore.set(on ? [x, ...rest] : rest);
  const { error } = await supabase.rpc("set_saved_idea", { p_session_id: getSessionId(), p_item_id: x.id, p_on: on, p_idea: on ? { idea: x.idea, yours: x.yours, handle: x.handle, about: x.about ?? null } : null });
  if (!error) return true;
  const was = before.find((y) => y.id === x.id);
  savedIdeasStore.update((list) => {
    const others = list.filter((y) => y.id !== x.id);
    return was ? [was, ...others] : others;
  });
  return false;
}

export function useSaveIdea(x: SavedIdea) {
  const saved = useLocal(savedIdeasStore).some((y) => y.id === x.id);
  const toggle = async () => {
    const on = !saved;
    toast(on ? "Idea saved. Find it in Ideas" : "Idea removed", { id: "save-idea" });
    if (!(await setSavedIdea(x, on))) toast.error("That didn't save. Check your connection and try again.", { id: "save-idea" });
    return on;
  };
  return { saved, toggle };
}

/* ---------- First lines: the shape of an opening, kept for a later script ---------- */
export interface SavedLine {
  video_id: string;
  handle: string;
  shape: string;
}
export const savedLinesStore = createLocalStore<SavedLine[]>("rr_saved_lines", []);

export async function setSavedLine(line: SavedLine, on: boolean): Promise<boolean> {
  const before = savedLinesStore.get();
  const rest = before.filter((l) => l.video_id !== line.video_id);
  savedLinesStore.set(on ? [line, ...rest] : rest);
  const { error } = await supabase.rpc("set_saved_line", { p_session_id: getSessionId(), p_video_id: line.video_id, p_on: on });
  if (!error) return true;
  const was = before.find((l) => l.video_id === line.video_id);
  savedLinesStore.update((list) => {
    const others = list.filter((l) => l.video_id !== line.video_id);
    return was ? [was, ...others] : others;
  });
  return false;
}

export function useSaveLine(line: SavedLine) {
  const saved = useLocal(savedLinesStore).some((l) => l.video_id === line.video_id);
  const toggle = async () => {
    const on = !saved;
    toast(on ? "Line saved. Find it in Plan" : "Line removed", { id: "save-line" });
    if (!(await setSavedLine(line, on))) toast.error("That didn't save. Check your connection and try again.", { id: "save-line" });
    return on;
  };
  return { saved, toggle };
}
