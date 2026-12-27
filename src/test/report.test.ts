import { describe, expect, it } from "vitest";
import { cardReason, reportHeadline, viewsTrend, type FilmCard, type FilmIdea, type ReportNumbers } from "@/lib/report";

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
});
