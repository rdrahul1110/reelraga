import { queryOptions } from "@tanstack/react-query";
import { getSessionId } from "./local";
import { supabase } from "./supabase";

/** Private links for single creators (/for/<key>): their ideas, and what they answered. Edge function film-next-vote. */
export type Answer = "film" | "no";
export interface InviteIdea { id: number; line: string; film: string[]; from: { name: string | null; day: string; link: string } | null }
export type Invite = { ok: true; name: string; handle: string; ideas: InviteIdea[]; answers: Partial<Record<number, Answer>> } | { ok: false; reason: string };

const call = async (body: Record<string, unknown>) => {
  // next to the database, like creator-report
  const { data, error } = await supabase.functions.invoke("film-next-vote?forceFunctionRegion=ap-south-1", { body: { ...body, session_id: getSessionId() } });
  return error || !data ? { ok: false, reason: "error" } : data;
};
export const inviteQuery = (key: string) =>
  queryOptions({ queryKey: ["invite", key], queryFn: async () => (await call({ key })) as Invite, staleTime: Infinity, refetchOnWindowFocus: false, retry: false });
export const saveAnswer = async (key: string, id: number, vote: Answer): Promise<boolean> => (await call({ key, id, vote })).ok === true;
/** Takes the daily limit on handles off this browser. Only with the private key from Rahul's own link. */
export const markMyDevice = async (device: string): Promise<boolean> => (await call({ device })).ok === true;
