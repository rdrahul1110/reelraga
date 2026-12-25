import { describe, expect, it } from "vitest";
import { cleanHandle, handleOk, tasteLine, tastePicks, topTaste, type PickReel } from "@/lib/explore";

const reel = (video_id: string, handle: string, taste: string, watched = true): PickReel => ({ video_id, handle, taste, watched, thumb: null, views: 1000, followers: 100, reach_x: 10, page: "style", line: null, song: null });

describe("handle box", () => {
  it("accepts a handle however people paste it", () => {
    expect(cleanHandle(" @_Varun_Iyer ")).toBe("_varun_iyer");
    expect(cleanHandle("https://www.instagram.com/_varun_iyer/?hl=en")).toBe("_varun_iyer");
    expect(cleanHandle("name/")).toBe("name");
  });
  it("turns down what can't be a handle", () => {
    expect(handleOk("varun iyer")).toBe(false);
    expect(handleOk("")).toBe(false);
    expect(handleOk("a".repeat(31))).toBe(false);
    expect(handleOk("varun.iyer_1")).toBe(true);
  });
});

describe("taste", () => {
  const cards = [reel("1", "a", "talk"), reel("2", "a", "talk"), reel("3", "b", "me"), reel("4", "c", "talk"), reel("5", "d", "wait", false)];
  it("names what they liked most; a tie goes to the first like", () => {
    expect(topTaste([{ id: "3", taste: "me" }, { id: "1", taste: "talk" }, { id: "4", taste: "talk" }])).toBe("talk");
    expect(topTaste([{ id: "3", taste: "me" }, { id: "1", taste: "talk" }])).toBe("me");
    expect(topTaste([])).toBeNull();
    expect(tasteLine("fitness", [])).toMatch(/mix/);
    expect(tasteLine("singing", [{ id: "x", taste: "old" }])).toBe("You like old favourites");
  });
  it("puts their kind first, skips what they passed, one per creator while it can", () => {
    const picks = tastePicks(cards, { liked: [{ id: "4", taste: "talk" }], passed: ["3"] });
    expect(picks.map((p) => p.video_id)).toEqual(["4", "1", "5"]);
  });
  it("still fills three when few creators are left", () => {
    expect(tastePicks(cards.slice(0, 3), { liked: [], passed: [] })).toHaveLength(3);
  });
});

describe("whose account is it", () => {
  it("asks again for handles saved before we asked, and after every new search", async () => {
    const { askAgain, isMine, myHandleStore, rememberMe } = await import("@/lib/explore");
    myHandleStore.set({ handle: "a", usual_views: 1, followers: 1 });
    expect(isMine(myHandleStore.get(), "a")).toBe(false);
    rememberMe({ ok: true, handle: "a", followers: 1, reels_read: 5, usual_views: 1, best_views: 2, niche: null, picks: [] });
    expect(isMine(myHandleStore.get(), "a")).toBe(true);
    expect(isMine(myHandleStore.get(), "b")).toBe(false);
    askAgain();
    expect(isMine(myHandleStore.get(), "a")).toBe(false);
  });
  it("reads up to 3 creator names, also from pasted links", async () => {
    const { namesFrom } = await import("@/lib/explore");
    expect(namesFrom("@One,https://www.instagram.com/two.x/,one,bad name,three,four")).toEqual(["one", "two.x", "three"]);
  });
});
