import { beforeEach, describe, expect, it } from "vitest";
import { followStore, hitLine, isFollowed, keepsWorking, knownFor, toggleFollow, whyThese, type CreatorTrait } from "@/lib/creators";

const t = (k: string, v: string, n: number): CreatorTrait => ({ k, v, n });

describe("what a creator is known for", () => {
  it("only says what most of their good Reels share", () => {
    const c = { hits: 4, traits: [t("format", "text_over_broll", 3), t("message_type", "mindset_belief", 4), t("hook_type", "bold_claim", 2), t("length", "under_15", 3), t("length", "under_30", 1)] };
    expect(knownFor(c)).toBe("Known for mindset messages, words over training clips");
    expect(keepsWorking(c)).toEqual(["3 of 4 put words over training clips", "All 4 share a mindset message", "3 of 4 are under 15 seconds"]);
  });
  it("leads with what sets them apart from others in the niche", () => {
    const c = { hits: 3, traits: [{ ...t("playing_style", "lead_solo", 3), u: 0.8 }, { ...t("framing", "closeup_hands", 3), u: 0.4 }, { ...t("song_fame", "famous_classic", 2), u: 0.8 }] };
    expect(knownFor(c)).toBe("Known for close-ups of the hands, lead guitar");
  });
  it("counts home rooms together and short Reels as under 30 seconds", () => {
    const c = { hits: 2, traits: [t("setting", "bedroom", 1), t("setting", "mirror", 1), t("length", "under_15", 1), t("length", "under_30", 1), t("format", "other", 2)] };
    expect(keepsWorking(c)).toEqual(["Both are under 30 seconds", "Both are filmed at home"]);
  });
  it("says nothing when nothing repeats, and stays factual for one Reel", () => {
    expect(knownFor({ hits: 2, traits: [t("format", "ootd", 1), t("format", "transition", 1)] })).toBeNull();
    expect(keepsWorking({ hits: 1, traits: [t("format", "ootd", 1)] })).toEqual(["Outfit of the day"]);
  });
});

describe("honest lines", () => {
  it("only says 'took off' when a Reel went far past their followers", () => {
    expect(hitLine({ hits: 3, big: 3 })).toBe("3 Reels took off");
    expect(hitLine({ hits: 4, big: 3 })).toBe("4 good Reels, 3 took off");
    expect(hitLine({ hits: 1, big: 0 })).toBe("1 Reel did better than usual");
  });
  it("only says 'close to your size' when it is true for all of them", () => {
    expect(whyThese([{ followers: 5000, hits: 2 }, { followers: 700, hits: 3 }], 2000)).toMatch(/Close to your size, and it worked more than once/);
    expect(whyThese([{ followers: 5000, hits: 2 }, { followers: 300000, hits: 3 }], 2000)).toBe("It worked for them more than once");
    expect(whyThese([{ followers: 5000, hits: 1 }], null)).toBe("Their Reels did better than usual");
  });
});

describe("follow", () => {
  beforeEach(() => followStore.set([]));
  it("follows and unfollows", () => {
    expect(toggleFollow({ handle: "a", niche: "fitness" })).toBe(true);
    expect(isFollowed(followStore.get(), "a")).toBe(true);
    expect(toggleFollow({ handle: "a", niche: "fitness" })).toBe(false);
    expect(followStore.get()).toEqual([]);
  });
});
