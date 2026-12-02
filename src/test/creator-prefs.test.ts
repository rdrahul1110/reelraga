import { describe, expect, it } from "vitest";
import { VIDEOS, type Video } from "@/data/mockData";
import { capSongRepeats, clusterFeed, songKey } from "@/lib/discovery";
import { createOnceSet, thinNicheKey, type DemandContext } from "@/lib/demandLog";
import { addArtist, DEFAULT_PREFS, nextStep } from "@/lib/prefs";

const base = VIDEOS[0]!;
const vid = (id: string, over: Partial<Video> = {}) => ({ video: { ...base, id, ...over } });

describe("song diversity cap", () => {
  it("never keeps more than 2 cards of the same song", () => {
    const items = [vid("a", { song: "Kesariya" }), vid("b", { song: "kesariya" }), vid("c", { song: "Kesariya (unplugged)" })];
    expect(capSongRepeats(items).map((m) => m.video.id)).toEqual(["a", "b"]);
  });
  it("never collapses blank or Original audio songs", () => {
    expect(songKey("Original audio")).toBeNull();
    expect(songKey("  ")).toBeNull();
    const items = ["Original audio", "Original audio", "Original audio", ""].map((song, i) => vid(`o${i}`, { song }));
    expect(capSongRepeats(items)).toHaveLength(4);
  });
});

describe("pattern clusters", () => {
  it("groups 3+ cards sharing a primary sub-style under one header", () => {
    const items = [
      vid("1", { sub_styles: ["sad"], instrument: "keys", setup_type: "phone" }),
      vid("2", { sub_styles: ["romantic"] }),
      vid("3", { sub_styles: ["sad", "romantic"], instrument: "keys", setup_type: "phone" }),
      vid("4", { sub_styles: ["sad"], instrument: "keys", setup_type: "phone" }),
    ];
    const segs = clusterFeed(items, "1K–10K");
    expect(segs).toHaveLength(2);
    const first = segs[0]!;
    expect(first.kind).toBe("cluster");
    if (first.kind === "cluster") {
      expect(first.items.map((m) => m.video.id)).toEqual(["1", "3", "4"]);
      expect(first.header).toBe("Sad piano covers · Phone-shot · Breaking out for 1K–10K accounts");
    }
  });
  it("adds no header when fewer than 3 share a sub-style", () => {
    const items = [vid("1", { sub_styles: ["sad"] }), vid("2", { sub_styles: ["sad"] }), vid("3", { sub_styles: ["retro"] })];
    expect(clusterFeed(items, "<1K").every((s) => s.kind === "single")).toBe(true);
  });
});

describe("thin-niche logging", () => {
  const ctx: DemandContext = {
    genre: "punjabi",
    selected_styles: ["a-cappella", "sad"],
    time_window: "7d",
    follower_tier: "<1K",
    setup: "phone",
    exact_match_count: 0,
  };
  it("logs a filter combo only once", () => {
    const once = createOnceSet();
    const key = thinNicheKey(ctx, "phone");
    expect(once(key)).toBe(true);
    expect(once(thinNicheKey({ ...ctx, selected_styles: ["sad", "a-cappella"] }, "phone"))).toBe(false);
    expect(once(thinNicheKey({ ...ctx, time_window: "30d" }, "phone"))).toBe(true);
  });
});

describe("onboarding step", () => {
  it("shows once, then goes straight to the stage screen or feed", () => {
    expect(nextStep(DEFAULT_PREFS, false)).toBe("/onboarding");
    expect(nextStep({ ...DEFAULT_PREFS, onboardingSkipped: true }, false)).toBe("/benchmark");
    expect(nextStep({ ...DEFAULT_PREFS, onboardingCompleted: true }, true)).toBe("/feed");
  });
  it("adds typed artists without blanks or duplicates", () => {
    expect(addArtist(["Arijit"], "  arijit ")).toEqual(["Arijit"]);
    expect(addArtist(["Arijit"], "   ")).toEqual(["Arijit"]);
    expect(addArtist(["Arijit"], "Sonu  Nigam")).toEqual(["Arijit", "Sonu Nigam"]);
  });
});
