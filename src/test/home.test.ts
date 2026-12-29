import { beforeEach, describe, expect, it } from "vitest";
import { ANGLE, SIZE } from "@/components/script/ShotFrame";
import { fmtClock, fmtLakh } from "@/lib/format";
import { FILM_REEL, IDEAS, LONG_STARTS, PARTS, RESULT_REEL, SCRIPTS, SHORT_STARTS, SHOT_LIST, WALL, WATCHED_REEL, median, reached } from "@/lib/homeShowcase";
import { browseAllStore, fillGenre, openNiche, startAnswersStore, startBrowsing } from "@/lib/landing";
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
  it("has a line for every part of each example script", () => {
    for (const s of SCRIPTS) for (const list of [s.lines, LONG_STARTS, SHORT_STARTS]) expect(list).toHaveLength(PARTS.length);
  });
  it("films the parts of the shorter script, in order, with labels the app knows", () => {
    const times = SHOT_LIST.map((x) => SHORT_STARTS[x.part]!);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    for (const x of SHOT_LIST) {
      expect(SCRIPTS[0]!.lines[x.part]).toBeTruthy();
      expect(SIZE[x.size]).toBeTruthy();
      expect(ANGLE[x.angle]).toBeTruthy();
    }
  });
});

describe("I don't post Reels yet", () => {
  beforeEach(() => {
    startAnswersStore.set({});
    profileStore.set(null);
    browseAllStore.set(false);
  });
  it("opens every niche at once, with nothing left to ask", () => {
    expect(startBrowsing()).toBe("/browse");
    expect(browseAllStore.get()).toBe(true);
    expect(startAnswersStore.get()).toMatchObject({ size: "new", done: true });
    expect(profileStore.get()?.followers).toBeUndefined(); // never a number they did not give
  });
  it("keeps what someone already told us", () => {
    startAnswersStore.set({ niche: "singing", size: "10kplus", goal: "views", done: true });
    profileStore.set({ followers: 20000 });
    startBrowsing();
    expect(startAnswersStore.get()).toMatchObject({ niche: "singing", size: "10kplus", goal: "views" });
    expect(profileStore.get()?.followers).toBe(20000);
  });
  it("opens one niche from the bar and keeps the genre between Guitar and Singing", () => {
    startBrowsing();
    expect(openNiche("grwm")).toBe("/style");
    expect(browseAllStore.get()).toBe(false);
    expect(openNiche("guitar")).toBe("/feed");
    fillGenre("bollywood");
    expect(profileStore.get()).toMatchObject({ genre: "bollywood", instrument: "guitar" });
    expect(openNiche("singing")).toBe("/feed");
    fillGenre("punjabi");
    expect(profileStore.get()?.genre).toBe("bollywood");
    expect(profileStore.get()?.instrument).not.toBe("guitar");
  });

  it("shows a Reel beside the shot list that no other part of the page uses", () => {
    expect([...WALL.flat(), ...IDEAS.map((x) => x.id), WATCHED_REEL, RESULT_REEL]).not.toContain(FILM_REEL);
  });
});
