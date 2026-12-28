import type { Profile } from "./local";

type Numbers = Pick<Profile, "followers" | "usual_views">;

/** What the size answers ("Just starting", "Under 1K"...) are stored as. */
export const SIZE_FOLLOWERS = { new: 50, under1k: 500, "1k10k": 3000, "10kplus": 20000 } as const;
const STAND_INS: readonly number[] = Object.values(SIZE_FOLLOWERS);

/**
 * Only the numbers they really gave us. A size is good enough to choose Reels, but never to say "300 of your 250 target".
 * Profiles saved before we kept followers_exact: a number that is exactly a size's stand-in counts as a size.
 */
export function ownNumbers(p: Pick<Profile, "followers" | "followers_exact" | "usual_views"> | null): Numbers {
  const real = p?.followers != null && (p.followers_exact === true || !STAND_INS.includes(p.followers));
  return { ...(real ? { followers: p.followers! } : {}), ...(p?.usual_views != null ? { usual_views: p.usual_views } : {}) };
}

/** A breakout is 5× your followers; without followers, 5× your usual views. */
export function breakoutTarget(p: Numbers | null): number | null {
  if (p?.followers && p.followers > 0) return 5 * p.followers;
  if (p?.usual_views && p.usual_views > 0) return 5 * p.usual_views;
  return null;
}

export type Verdict = { kind: "breakout" } | { kind: "multiple"; times: number } | { kind: "not_yet" } | { kind: "logged" };

/** "logged" = we have nothing of theirs to compare with, so we say nothing about how it did. */
export function checkinVerdict(views: number, p: Numbers | null): Verdict {
  const target = breakoutTarget(p);
  if (target === null) return { kind: "logged" };
  if (views >= target) return { kind: "breakout" };
  const usual = p?.usual_views;
  if (usual && usual > 0 && views >= usual) return { kind: "multiple", times: views / usual };
  return { kind: "not_yet" };
}
