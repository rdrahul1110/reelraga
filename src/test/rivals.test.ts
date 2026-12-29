import { describe, expect, it } from "vitest";
import { likeView, rivalReelLine, rivalsRunning, rivalStep, toggleRival, type Rival, type RivalJob } from "@/lib/rivals";

describe("closest competitors", () => {
  it("calls a Reel a hit only from 3 times their own usual", () => {
    expect(rivalReelLine({ link: "", views: 9000, day: "2026-12-01", times: 5.8 })).toBe("5.8× their usual, 1 Dec");
    expect(rivalReelLine({ link: "", views: 9000, day: "2026-12-01", times: 2.9 })).toBe("Their best lately, 1 Dec");
  });
  it("lets them tick 3 creators, and untick again", () => {
    expect(toggleRival(["a", "b", "c"], "d")).toEqual(["a", "b", "c"]);
    expect(toggleRival(["a", "b", "c"], "b")).toEqual(["a", "c"]);
    expect(toggleRival(["a"], "b")).toEqual(["a", "b"]);
  });
  it("keeps asking until the search ended", () => {
    const job = { ok: true as const, id: 1, handle: "x", followers: 1, kind: null, reason: null, picks: [] };
    expect(rivalsRunning({ ...job, state: "searching" })).toBe(true);
    expect(rivalsRunning({ ...job, state: "done" })).toBe(false);
    expect(rivalsRunning({ ok: false, reason: "full" })).toBe(false);
    expect(rivalStep("checking")).toBe(3);
  });
});

describe("creators like you, in the report", () => {
  const p = (handle: string): Rival => ({ handle, followers: 5000, usual: 2000, known: true, close: true, why: null, top: [] });
  const job = (picks: Rival[], reason: string | null, state: "done" | "failed" | "searching" = "done", id = 1): RivalJob => ({ ok: true, id, handle: "x", state, followers: 1, kind: null, reason, picks });
  it("shows saved creators at once, and offers a search when there are few", () => {
    expect(likeView(undefined, undefined, false).show).toBe("checking");
    expect(likeView(job([p("a"), p("b"), p("c"), p("d")], null), undefined, false)).toMatchObject({ show: "list", more: null });
    expect(likeView(job([p("a")], "more"), undefined, false)).toMatchObject({ show: "list", more: "offer" });
    expect(likeView(job([], "more"), undefined, false).show).toBe("offer");
    expect(likeView(job([], "error", "failed"), undefined, false).show).toBe("offer");
  });
  it("steps aside when it is switched off", () => {
    expect(likeView({ ok: false, reason: "off" }, undefined, false).show).toBe("off");
  });
  it("says so when nobody is close enough, without offering the same search again", () => {
    expect(likeView(job([], "none"), undefined, false)).toMatchObject({ show: "problem", reason: "none" });
    expect(likeView(job([], "more"), job([], "none", "done", 2), true)).toMatchObject({ show: "problem", reason: "none" });
  });
  it("keeps the creators they already saw while a search runs, and when it breaks off", () => {
    const had = job([p("a")], "more");
    expect(likeView(had, job([], null, "searching", 2), true)).toMatchObject({ show: "searching", id: 1, picks: [{ handle: "a" }] });
    expect(likeView(had, { ok: false, reason: "full" }, true)).toMatchObject({ show: "list", id: 1, reason: "full" });
    expect(likeView(had, job([p("a"), p("b")], "busy", "done", 2), true)).toMatchObject({ show: "list", id: 2, more: "busy" });
    expect(likeView(job([], "more"), job([], "busy", "done", 2), true)).toMatchObject({ show: "problem", reason: "busy" });
  });
});
