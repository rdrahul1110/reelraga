import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HowItDid, TakeRows, takeRows } from "@/components/reel/WhyPage";
import type { Reason } from "@/lib/api";
import { bareQuote, musicTake, plainReason, styleTake } from "@/lib/take";

afterEach(cleanup);
const why = (field: string, sentence: string, confidence = "strong") => ({ field, sentence, confidence }) as unknown as Reason;
const made = { voice: "A soft male voice.", backing: "none", setting: "bedroom_home", lighting: null, instrument: "guitar", text_style: null, first_3s_text: '" Pov - you miss someone "' };

describe("a music Reel without parts", () => {
  it("says raw reasons in plain words", () => {
    expect(plainReason("Shot Distance: wide")).toBe("Wide shot");
    expect(plainReason("Face Visible: partly")).toBe("Face partly visible");
    expect(plainReason("Twist: unusual instrument")).toBe("Unusual instrument");
    expect(plainReason("No backing track")).toBe("No backing track");
    expect(bareQuote(made.first_3s_text)).toBe("Pov - you miss someone");
  });
  it("puts strong reasons first and marks early signs", () => {
    const rows = musicTake({ song: "Labon Ko", beats: null, how_it_was_made: made, reasons: [why("hook_type", "Opens on a text card"), why("first_vocal", "Voice comes in late", "early_signal"), why("loop_ending", "Cuts off mid-line", "early_signal")] });
    expect(rows.map((r) => r.id)).toEqual(["song", "start", "sound", "end"]);
    expect(rows[1]).toMatchObject({ short: "Opens on a text card", early: false, lines: [{ text: "Voice comes in late", early: true }] });
    expect(rows[3]!.early).toBe(true);
    expect(rows[2]!.lines.map((l) => l.text)).toEqual(["Voice only", "Instrument: guitar"]);
  });
  it("loses no reason, also when the backend sends a new kind", () => {
    const reasons = ["era", "people_count", "text_overlay", "twist", "brand_new"].map((f) => why(f, `about ${f}`));
    for (const song of ["X", null]) {
      const all = JSON.stringify(musicTake({ song, beats: null, how_it_was_made: null, reasons }));
      reasons.forEach((r) => expect(all).toContain(r.sentence));
    }
  });
  it("shows nothing when there is nothing to say", () => {
    expect(musicTake({ song: null, beats: null, how_it_was_made: null, reasons: null })).toEqual([]);
  });
});

it("a style Reel without parts keeps every line, in the same order as the others", () => {
  const rows = styleTake([
    { group: "Look", text: "Gym", share: null },
    { group: "Opening", text: "Opens with a lift", share: "7 of 32 do this" },
    { group: "Opening", text: "Face on screen", share: null },
  ]);
  expect(rows.map((r) => r.label)).toEqual(["The start", "The look"]);
  expect(rows[0]!.lines.map((l) => l.text)).toEqual(["7 of 32 do this", "Face on screen"]);
});

it("a row with nothing more to say can't be opened", () => {
  render(<TakeRows rows={takeRows([{ id: "start", label: "The start", short: "A", lines: [{ text: "more" }] }, { id: "end", label: "The ending", short: "B", lines: [] }])} />);
  const [b, ...others] = screen.getAllByRole("button");
  expect(others).toHaveLength(0);
  fireEvent.click(b!);
  expect(b!.getAttribute("aria-expanded")).toBe("true");
});

it("How it did leaves out numbers we don't have", () => {
  render(<HowItDid badge={null} breakout={false} handle="a" reach={null} views={1200} followers={null} usual={null} />);
  expect(screen.getByText("Views")).toBeTruthy();
  expect(screen.queryByText("Followers")).toBeNull();
  expect(screen.queryByText("Usual views")).toBeNull();
});
