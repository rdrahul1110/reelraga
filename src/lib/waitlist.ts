import { supabase } from "./supabase";

/** Waitlist calls. The browser can only add itself and read its own place in line. */

export interface WaitlistStatus {
  referral_code: string;
  position: number;
  referrals: number;
  total: number;
  already?: boolean;
}

export interface JoinInput {
  name: string;
  email?: string;
  whatsapp?: string;
  consent_email?: boolean;
  consent_whatsapp?: boolean;
  /** What they create (fitness, music, food...), picked from a list at sign-up. */
  creator_type?: string;
  /** Optional Instagram handle, so their account audit can be ready on day one. */
  instagram?: string;
}

/** Creator categories offered at sign-up. Music, fashion and GRWM first: where we start. */
export const CREATOR_CATEGORIES = [
  "Singing",
  "Guitar / instrument",
  "Fashion / outfits",
  "Beauty / GRWM",
  "Dance",
  "Fitness",
  "Food",
  "Comedy",
  "Travel",
  "Lifestyle / vlogs",
  "Education",
  "Tech",
  "Gaming",
  "Art / DIY",
  "Parenting / family",
  "Something else",
] as const;

export interface Answers {
  creator_type?: string;
  followers_range?: string;
  genre?: string;
  setup?: string;
  struggle?: string;
  instagram?: string | undefined;
  name?: string | undefined;
}

const CODE_KEY = "riyaz_waitlist_code";

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Where the visitor came from, for "which channel works" stats. */
function sourceInfo() {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) {
    const v = q.get(k);
    if (v) utm[k] = v.slice(0, 60);
  }
  return {
    ref: q.get("ref") ?? undefined,
    source: utm["utm_source"] ?? (document.referrer ? new URL(document.referrer).hostname : "direct"),
    utm: Object.keys(utm).length ? utm : undefined,
  };
}

export async function joinWaitlist(input: JoinInput): Promise<WaitlistStatus> {
  const r = await rpc<WaitlistStatus>("join_waitlist", { p: { ...input, ...sourceInfo() } });
  try {
    window.localStorage.setItem(CODE_KEY, r.referral_code);
  } catch {
    /* private mode: fine */
  }
  return r;
}

export const saveAnswers = (code: string, answers: Answers) => rpc<{ saved: boolean }>("update_waitlist_answers", { p_code: code, p: answers });

export const getStatus = (code: string) => rpc<WaitlistStatus | null>("waitlist_status", { p_code: code });

export const getCount = () => rpc<{ count: number | null }>("waitlist_count");

export function savedCode(): string | null {
  try {
    return window.localStorage.getItem(CODE_KEY);
  } catch {
    return null;
  }
}

export function inviteLink(code: string): string {
  const base = typeof window === "undefined" ? "" : window.location.origin;
  return `${base}/?ref=${code}`;
}

// ---- Private preview of the app while we are on the waitlist -------------------

/** Anyone opening a link with ?preview=<this key> once can use the full app on that device. */
export const PREVIEW_KEY = "riyaz-88bfb604";
const PREVIEW_FLAG = "riyaz_preview_ok";

/** True when this page was opened with the preview key in its address (the link you share with testers). */
export function cameWithPreviewKey(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("preview") === PREVIEW_KEY;
}

export function checkPreviewAccess(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get("preview") === PREVIEW_KEY) window.localStorage.setItem(PREVIEW_FLAG, "1");
    if (q.get("preview") === "off") window.localStorage.removeItem(PREVIEW_FLAG);
    return window.localStorage.getItem(PREVIEW_FLAG) === "1";
  } catch {
    return false;
  }
}

/** "Try it free" on the waitlist page: opens the free app on this device without the tester link. */
export function unlockPreview(): void {
  try {
    window.localStorage.setItem(PREVIEW_FLAG, "1");
  } catch {
    /* private mode: the gate will send them back to the waitlist page */
  }
}
