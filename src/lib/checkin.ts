import type { Profile } from "./local";

/** A breakout is 5× your followers; without followers, 5× your usual views. */
export function breakoutTarget(p: Pick<Profile, "followers" | "usual_views"> | null): number | null {
  if (p?.followers && p.followers > 0) return 5 * p.followers;
  if (p?.usual_views && p.usual_views > 0) return 5 * p.usual_views;
  return null;
}

export type Verdict = { kind: "breakout" } | { kind: "multiple"; times: number } | { kind: "not_yet" };

export function checkinVerdict(views: number, p: Pick<Profile, "followers" | "usual_views"> | null): Verdict {
  const target = breakoutTarget(p);
  if (target !== null && views >= target) return { kind: "breakout" };
  const usual = p?.usual_views;
  if (usual && usual > 0 && views >= usual) return { kind: "multiple", times: views / usual };
  return { kind: "not_yet" };
}
