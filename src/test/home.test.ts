import { beforeEach, describe, expect, it } from "vitest";
import { fmtClock, fmtLakh } from "@/lib/format";
import { LONG_STARTS, PARTS, SCRIPTS, SHORT_STARTS, median, reached } from "@/lib/homeShowcase";
import { discoverPath, fillGenre, startAnswersStore, startAsNewcomer } from "@/lib/landing";
import { profileStore } from "@/lib/local";

describe("homepage numbers", () => {
  it("writes views the Indian way", () => {
    expect(fmtLakh(1354497)).toBe("13.5 lakh");
    expect(fmtLakh(2000000)).toBe("20 lakh");
    expect(fmtLakh(70070)).toBe("70,070");
    expect(fmtLakh(null)).toBe("—");
    expect([fmtClock(0), fmtClock(17), fmtClock(118)]).toEqual(["0:00", "0:17", "1:58"]);
  });
  it("finds the middle Reel and the step that is on", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
    expect(reached([1, 4, 7], 0)).toBe(-1);
    expect(reached([1, 4, 7], 5)).toBe(1);
  });
  it("has a line and a shot for every part of each example script", () => {
    for (const s of SCRIPTS) for (const list of [s.hinglish, s.english, s.shots, LONG_STARTS, SHORT_STARTS]) expect(list).toHaveLength(PARTS.length);
  });
});

describe("I don't post Reels yet", () => {
  beforeEach(() => {
    startAnswersStore.set({});
    profileStore.set(null);
  });
  it("opens a music niche without asking the quick questions again", () => {
    startAsNewcomer("guitar");
    fillGenre("bollywood");
    expect(startAnswersStore.get()).toMatchObject({ niche: "guitar", size: "new", done: true });
    expect(profileStore.get()).toMatchObject({ genre: "bollywood", instrument: "guitar" });
    expect(discoverPath("guitar", Boolean(profileStore.get()?.genre))).toBe("/feed");
  });
  it("goes back to singing from guitar and keeps a genre someone picked", () => {
    startAsNewcomer("guitar");
    fillGenre("bollywood");
    startAsNewcomer("singing");
    fillGenre("punjabi");
    expect(profileStore.get()?.genre).toBe("bollywood");
    expect(profileStore.get()?.instrument).not.toBe("guitar");
  });
});
