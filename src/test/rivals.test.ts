import { describe, expect, it } from "vitest";
import { rivalReelLine, rivalsRunning, rivalStep, toggleRival } from "@/lib/rivals";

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
