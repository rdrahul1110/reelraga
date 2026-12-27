import { describe, expect, it } from "vitest";
import { cardReason, loadingSlides, nextSlide, reportHeadline, reportProblem, stepLike, viewsTrend, waitStep, type EarlyFacts, type FilmCard, type FilmIdea, type ReportNumbers } from "@/lib/report";

const reel = { name: "Lambi Judai", views: 2004, day: "2026-08-10", link: "x" };
const idea: FilmIdea = { line: "a", film: [], reel, times_comments: null, song: null, source: null };
const card = (p: Partial<FilmCard>): FilmCard => ({ kind: "repeat", proven: true, proof: [7444, 4953], hidden: false, ideas: [idea], ...p });
const numbers: ReportNumbers = { usual: 2000, total: 25, best: [{ ...reel, views: 7000 }], usual_ones: [], lately: null, shared: null };

describe("the new report", () => {
  it("calls small changes steady", () => {
    expect(viewsTrend({ now: 2100, before: 2900 })).toBe("down");
    expect(viewsTrend({ now: 2700, before: 2900 })).toBe("steady");
    expect(viewsTrend({ now: 3400, before: 2900 })).toBe("up");
  });
  it("only claims a shared idea when there is one", () => {
    expect(reportHeadline(numbers)).toBe("Your best Reel got 3.5× your usual views");
    expect(reportHeadline({ ...numbers, shared: { count: 2, says: "are about jazz" } })).toBe("2 of your best 3 Reels are about jazz");
  });
  it("gives the reason with their own numbers", () => {
    expect(cardReason(card({}), idea, 2251)).toBe("2 of your best Reels use this idea: 7,444 and 4,953 views.");
    expect(cardReason(card({ proven: false, proof: [7444] }), idea, 2251)).toContain("Worth another try");
    expect(cardReason(card({ kind: "upgrade" }), idea, 2251)).toContain("got only 2,004 views");
    expect(cardReason(card({ kind: "upgrade" }), idea, 2000)).toContain("got 2,004 views");
    expect(cardReason(card({ kind: "second", hidden: true }), { ...idea, times_comments: 5 }, 2251)).toBe("Your Reel “Lambi Judai” got 5× your usual comments per view.");
  });
  it("links a step to their own Reel only when it is based on a real moment", () => {
    const like = [{ step: 2, at: 2, what: "cuts to the full outfit", reel }, { step: 3, at: 0, what: "x", reel }];
    expect(stepLike({ ...idea, like }, 2)?.text).toBe("Like in your 2,004-view Reel, at 2 seconds");
    expect(stepLike({ ...idea, like }, 3)?.text).toBe("Like in your 2,004-view Reel, at the start");
    expect(stepLike({ ...idea, like }, 1)).toBeNull();
    expect(stepLike(idea, 1)).toBeNull();
  });
});

describe("the loading screen", () => {
  const me = { handle: "a", followers: 1833, usual_views: 2074, best_views: 291382, best: { views: 291382, thumb: "best.jpg" } };
  const early: EarlyFacts = { total: 23, usual: 2074, views: 340964, comments: 627, weeks: 23, weekday: { day: 0, n: 6 }, talked: { n: 1, times: 4 }, covers: true };
  const cover = (n: number, kind: "best" | "usual" | "other", times: number) => ({ n, kind, times, views: Math.round(times * 2074), img: `${n}.jpg` });
  const covers = [cover(17, "best", 140.5), cover(4, "best", 2.5), cover(1, "other", 0.6), cover(8, "usual", 1)];
  it("starts with what is known after a few seconds and grows", () => {
    expect(loadingSlides(me, undefined, []).map((s) => s.id)).toEqual(["best", "usual", "followers", "fair", "young"]);
    const all = loadingSlides(me, early, covers);
    expect(all.map((s) => s.id)).toEqual(["best", "usual", "followers", "stadium", "talked", "weekday", "second", "rhythm", "comments", "fair", "young"]);
    expect(all[0]).toMatchObject({ big: "291K views", img: "best.jpg" });
    expect(all.find((s) => s.id === "stadium")!.small).toContain("fill it 10 times");
    expect(all.find((s) => s.id === "talked")!.img).toBe("1.jpg");
    expect(all.find((s) => s.id === "usual")!.img).toBe("8.jpg");
  });
  it("knows which step is running", () => {
    expect(waitStep({ ok: true, state: "reading" })).toBe(0);
    expect(waitStep({ ok: true, state: "reading", early: { ...early, covers: false } })).toBe(0);
    expect(waitStep({ ok: true, state: "reading", early })).toBe(1);
    expect(waitStep({ ok: true, state: "thinking", numbers })).toBe(2);
  });
  it("leaves out facts that aren't worth telling", () => {
    const small = loadingSlides({ ...me, best_views: 2500, best: null, followers: null }, { ...early, views: 9000, comments: null, weekday: null, talked: null, weeks: 1 }, []);
    expect(small.map((s) => s.id)).toEqual(["usual", "total", "fair", "young"]);
  });
  it("shows every fact once before any comes back, also facts that arrive late", () => {
    const few = loadingSlides(me, undefined, []).slice(0, 2);
    let shown: string[] = [];
    for (let i = 0; i < 3; i++) shown = nextSlide(few, shown);
    expect(shown).toEqual(["best", "usual", "best"]);
    const all = loadingSlides(me, early, covers);
    for (let i = 0; i < 9; i++) shown = nextSlide(all, shown);
    expect(shown.slice(3)).toEqual(["followers", "stadium", "talked", "weekday", "second", "rhythm", "comments", "fair", "young"]);
    expect(nextSlide(all, shown).at(-1)).toBe("usual");
    expect(nextSlide(few.slice(0, 1), ["best"])).toEqual(["best"]);
  });
  it("always has a plain sentence when there is no report", () => {
    expect(reportProblem("limit")).toContain("1:30 PM");
    expect(reportProblem("something new")).toBe(reportProblem("error"));
  });
});
