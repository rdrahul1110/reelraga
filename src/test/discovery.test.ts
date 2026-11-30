import { describe, expect, it } from "vitest";
import { ctaLabel, isSimilarStage, matchNiche, tierOf, toggleSubStyle } from "@/lib/discovery";
import { VIDEOS } from "@/data/mockData";

describe("sub-style selection", () => {
  it("blocks a 4th style", () => {
    const r = toggleSubStyle(["unplugged", "romantic", "sad"], "retro");
    expect(r.blocked).toBe("max");
    expect(r.styles).toHaveLength(3);
  });
  it("keeps at least 1 style", () => {
    const r = toggleSubStyle(["romantic"], "romantic");
    expect(r.blocked).toBe("min");
    expect(r.styles).toEqual(["romantic"]);
  });
});

describe("match counts and CTA", () => {
  it("shows exact + close when fewer than 6 exact matches", () => {
    expect(ctaLabel(4, 8)).toBe("See 4 Exact + 8 Close Matches →");
  });
  it("shows a single matching count at 6 or more exact", () => {
    expect(ctaLabel(14, 3)).toBe("See 14 Matching Reels →");
  });
  it("default Bollywood · Unplugged + Romantic · 30D lists exact before close, never zero", () => {
    const { exact, close } = matchNiche({ genre: "bollywood", subStyles: ["unplugged", "romantic"], window: "30d" });
    expect(exact.length).toBeGreaterThan(0);
    expect(exact.every((m) => m.video.sub_styles.includes("unplugged") && m.video.sub_styles.includes("romantic"))).toBe(true);
    expect(close.every((m) => m.matchedTags < 2)).toBe(true);
  });
  it("never returns an empty result for any genre", () => {
    for (const genre of ["bollywood", "indian-indie", "sufi-ghazal", "punjabi", "semi-classical"] as const) {
      const { exact, close } = matchNiche({ genre, subStyles: ["a-cappella", "retro", "mashup"], window: "latest" });
      expect(exact.length + close.length).toBeGreaterThan(0);
    }
  });
  it("respects the time window for exact matches", () => {
    const { exact } = matchNiche({ genre: "bollywood", subStyles: ["unplugged"], window: "latest" });
    expect(exact.every((m) => m.video.posted_days_ago <= 3)).toBe(true);
  });
});

describe("stage tiers", () => {
  it("buckets followers", () => {
    expect(tierOf(2400)).toBe("1K–10K");
    expect(tierOf(140000)).toBe("50K+");
    expect(tierOf(999)).toBe("<1K");
  });
  it("marks similar stage only within the same bracket", () => {
    const v = VIDEOS.find((x) => x.creator_followers === 8200)!;
    expect(isSimilarStage(v, "1K–10K")).toBe(true);
    expect(isSimilarStage(v, "10K–50K")).toBe(false);
  });
});
