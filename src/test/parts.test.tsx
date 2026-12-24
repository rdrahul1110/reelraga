import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: () => Promise.resolve({ error: null }) } }));
import { PartsCard } from "@/components/style/PartsCard";
import type { ReelParts } from "@/lib/api";
import { ownWords } from "@/lib/ownWords";
import { savedLinesStore } from "@/lib/saves";
import { deepStylePlan } from "@/lib/stylePlan";

const parts: ReelParts = {
  niche: "fitness",
  idea: { kind: "gap", short: "Starting again is a skill.", think: "If I lose, it's over.", says: "I can begin again.", why: "It's a common fear." },
  line: { real: "I don't fear losing. I know how to start from zero.", shape: "I don't fear [a fear]. I know how to [your answer].", why: "A fear, then a calm answer." },
  steps: null,
  look: { short: "One lift from behind", items: ["Phone behind you", "Dim gym", "One shot"] },
};
afterEach(cleanup);

describe("What you can take", () => {
  it("shows only the parts this Reel has, closed, one open at a time", () => {
    render(<PartsCard parts={parts} videoId="1" handle="a" />);
    const rows = screen.getAllByRole("button", { expanded: false });
    expect(rows.map((r) => r.textContent?.slice(0, 9))).toEqual(["The idea", "The first", "The look"].map((x) => expect.stringContaining(x.slice(0, 8))));
    fireEvent.click(rows[0]!);
    fireEvent.click(rows[1]!);
    expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(1);
  });
  it("never asks for typing or choosing: that is the script's job", () => {
    const { container } = render(<PartsCard parts={parts} videoId="1" handle="a" />);
    screen.getAllByRole("button", { expanded: false }).forEach((b) => fireEvent.click(b));
    expect(container.querySelectorAll("input, textarea, select, [contenteditable]")).toHaveLength(0);
  });
  it("names the parts for the niche: a song has a sound, not an idea or steps", () => {
    const song: ReelParts = { niche: "music", idea: { kind: "song", short: "A known song", think: null, says: "They play the chorus.", why: "People name the tune." }, line: null, start: { short: "Plugging in", why: "It builds up." }, steps: null, sound: { short: "Guitar only", items: ["No singing", "Clean tone"] }, look: parts.look };
    render(<PartsCard parts={song} videoId="1" handle="a" />);
    expect(screen.getAllByRole("button", { expanded: false }).map((r) => r.querySelector("span span")?.textContent)).toEqual(["The song", "The start", "The sound", "The look"]);
    expect(screen.queryByText("The idea")).toBeNull();
  });
  it("saves the shape, not the sentence", () => {
    render(<PartsCard parts={parts} videoId="1" handle="a" />);
    fireEvent.click(screen.getByText("The first line"));
    fireEvent.click(screen.getByRole("button", { name: "Save this line" }));
    expect(savedLinesStore.get()[0]?.shape).toBe(parts.line?.shape);
  });
});

describe("your version never repeats their sentence", () => {
  const theirs = ["I don't fear losing I know how to start from zero.", "Ego toh bhai bohot hai, ego ke chakkar mein bohot log chhod dete hain."];
  it("swaps a quoted copy for 'your own line' and leaves other tips alone", () => {
    expect(ownWords("Add white text saying 'I don't fear losing, I know how to start from zero'.", theirs)).toBe("Add white text saying your own line.");
    expect(ownWords("Put text on screen: 'I don't fear failing, I know how to build it all from scratch again.'", theirs)).toBe("Put text on screen: your own line");
    expect(ownWords("Lift your hardest weight (e.g. barbell squats) for 6 seconds.", theirs)).toContain("barbell squats");
  });
  it("drops a copy that isn't in quotes", () => {
    expect(ownWords("Say Ego toh bhai bohot hai with a serious face", theirs)).toBeNull();
  });
  it("cleans the filming checklist", () => {
    const plan = deepStylePlan({ beats: [{ t: "0:00", title: "Start", detail: "Phone at chest height.", fill: "Speak into the mic: 'Ego toh bhai bohot hai, ego ke chakkar mein bohot log chhod dete hain.'" }] } as never, [], theirs);
    expect(JSON.stringify(plan)).not.toMatch(/bohot hai/);
    expect(JSON.stringify(plan)).toMatch(/your own line/);
  });
});
