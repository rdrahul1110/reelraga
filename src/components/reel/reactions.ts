import { Bookmark, Heart, Mic, Mountain, ThumbsDown, type LucideIcon } from "lucide-react";
import type { Counts, Feedback } from "@/lib/api";

export interface ReactionDef {
  id: Feedback;
  label: string;
  Icon: LucideIcon;
  /** Which count to show, if the data source keeps one. */
  count?: keyof Counts;
}

export const REACTIONS: ReactionDef[] = [
  { id: "love", label: "Love it", Icon: Heart, count: "love" },
  { id: "not_my_style", label: "Not my style", Icon: ThumbsDown },
  { id: "cant_sing", label: "Too hard for me", Icon: Mountain, count: "cant_sing" },
  { id: "made_one", label: "I made one", Icon: Mic, count: "made_one" },
];

export const SAVE_REACTION: ReactionDef = { id: "saved", label: "Save", Icon: Bookmark, count: "saved" };
