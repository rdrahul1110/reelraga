import { describe, expect, it } from "vitest";
import { basisOf, editLine, editText, freshFlow, hasBlank, hintFrom, retime, scriptText, totalSecs } from "@/lib/scriptFlow";
import type { ReelParts, WrittenScript } from "@/lib/api";

const line = (text: string, mine?: boolean) => ({ text, stress: [], pause_after: 0, ...(mine ? { mine } : {}) });
const script: WrittenScript = {
  title: "Two weeks off", hooks: [],
  beats: [
    { name: "Start", t0: 0, t1: 3, lines: [line("Do hafte gym nahi gaya")], on_screen: "", film: [] },
    { name: "Fear", t0: 3, t1: 9, lines: [line("Wapas jaane mein darr lag raha tha"), line("Sab dekhenge yahi soch raha tha")], on_screen: "darr", film: [] },
  ],
};
const parts = (over: object) => ({ niche: "fitness", idea: { kind: "gap", short: "Start again", think: "If I lose, it's all over.", says: "I can begin again.", why: "x" }, line: null, steps: null, look: { short: "", items: [] }, ...over }) as unknown as ReelParts;

describe("script flow", () => {
  it("keeps what the person wrote and counts the time from the words", () => {
    const s = editLine(script, 1, 0, "  Main sach mein bahut zyada darr gaya tha us din  ");
    expect(s.beats[1]!.lines[0]).toMatchObject({ text: "Main sach mein bahut zyada darr gaya tha us din", mine: true });
    expect(s.beats[1]!.lines[1]!.mine).toBeUndefined();
    expect(totalSecs(s)).toBeGreaterThan(totalSecs(retime(script)));
    expect(s.beats[1]!.t0).toBe(s.beats[0]!.t1);
  });
  it("removes an emptied sentence but never the first line", () => {
    expect(editLine(script, 1, 1, " ").beats[1]!.lines).toHaveLength(1);
    expect(editLine(script, 0, 0, "")).toBe(script);
  });
  it("leaves the clock alone when nobody talks", () => {
    const silent: WrittenScript = { title: "t", hooks: [], caption: "c", beats: [{ name: "a", t0: 0, t1: 4, lines: [], on_screen: "x", film: ["f"] }] };
    expect(retime(silent)).toBe(silent);
    expect(editText(silent, 0, "naya text").beats[0]!.on_screen).toBe("naya text");
    expect(scriptText(silent)).toContain("Caption: c");
  });
  it("turns the Reel's idea into a question about the person, and stays quiet for music", () => {
    expect(hintFrom(parts({}))).toBe("Did you ever think “If I lose, it's all over”? What happened after that?");
    expect(hintFrom(parts({ niche: "music" }))).toBeNull();
    expect(hintFrom(null)).toBeNull();
  });
  it("an answered question is new material, a skipped one is not", () => {
    const f = freshFlow("fitness", { thought: "a b c", questions: [{ q: "Q", example: "", a: "" }] });
    const g = { ...f, questions: [{ q: "Q", example: "", a: "it was raining" }] };
    expect(basisOf(g).twists).not.toBe(basisOf(f).twists);
    expect(basisOf(g).script).not.toBe(basisOf(f).script);
  });
  it("only asks the AI again when something it was built on changed", () => {
    const f = freshFlow("fitness", { thought: "a b c" });
    expect(basisOf({ ...f, twist: { think: "x", found: "y" } }).twists).toBe(basisOf(f).twists);
    expect(basisOf({ ...f, twist: { think: "x", found: "y" } }).lines).not.toBe(basisOf(f).lines);
    expect(basisOf({ ...f, line: { text: "z", mine: true } }).script).not.toBe(basisOf(f).script);
  });
  it("spots blanks that still need filling", () => {
    expect(hasBlank("Find a way to [the one result].")).toBe(true);
    expect(hasBlank("Find a way to win.")).toBe(false);
  });
});
