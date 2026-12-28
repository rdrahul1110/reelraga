import { describe, expect, it } from "vitest";
import { reelAge } from "@/lib/format";

// 28 December 2026, 1:30 AM in India (still 27 December in UTC).
const NOW = Date.parse("2026-12-27T20:00:00Z");
const label = (iso: string) => reelAge(iso, NOW)?.label;

describe("reel age badge", () => {
  it("counts days by India's calendar, not UTC", () => {
    expect(label("2026-12-27T18:45:00Z")).toBe("Posted today"); // 12:15 AM on the 28th in India
    expect(label("2026-12-27T18:15:00Z")).toBe("Yesterday"); // 11:45 PM on the 27th in India
  });
  it("moves from days to weeks, months and years", () => {
    expect(label("2026-12-24T01:32:02Z")).toBe("4 days ago");
    expect(label("2026-12-15T12:00:43Z")).toBe("13 days ago");
    expect(label("2026-12-14T12:00:00Z")).toBe("2 weeks ago");
    expect(label("2026-11-28T12:00:00Z")).toBe("1 month ago");
    expect(label("2025-12-31T12:00:00Z")).toBe("11 months ago");
    expect(label("2024-12-20T12:00:00Z")).toBe("2 years ago");
  });
  it("is fresh through day 7 only", () => {
    expect(reelAge("2026-12-21T06:00:00Z", NOW)).toMatchObject({ days: 7, fresh: true });
    expect(reelAge("2026-12-20T06:00:00Z", NOW)).toMatchObject({ days: 8, fresh: false });
  });
  it("shows nothing without a usable date, and never a negative age", () => {
    expect(reelAge(null, NOW)).toBeNull();
    expect(reelAge("not a date", NOW)).toBeNull();
    expect(label("2026-12-29T00:00:00Z")).toBe("Posted today");
  });
});
