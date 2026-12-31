import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { functions: { invoke } } }));

import { askResize, askScript, freshFlow, totalSecs } from "@/lib/scriptFlow";
import type { WrittenScript } from "@/lib/api";

const say = (text: string) => ({ text, stress: [], pause_after: 0 });
const written: WrittenScript = {
  title: "Biceps",
  hooks: [],
  beats: [
    {
      name: "Start",
      t0: 0,
      t1: 4,
      lines: [say("Ek bhi rep nahi hua.")],
      on_screen: "",
      film: ["f"],
    },
    {
      name: "Now",
      t0: 4,
      t1: 9,
      lines: [say("Roz mummy ko biceps feel karwati hoon.")],
      on_screen: "",
      film: ["f"],
    },
  ],
};
const fixed: WrittenScript = {
  ...written,
  beats: [
    written.beats[0]!,
    { ...written.beats[1]!, lines: [say("Lagbhag roz mummy ko biceps feel karwati hoon.")] },
  ],
};
const flow = freshFlow("fitness", {
  thought: "I almost cried at the gym",
  questions: [{ q: "And now?", example: "", a: "Almost every day my mom feels my biceps" }],
  line: { text: "Ek bhi rep nahi hua.", mine: true },
});
const lang = { language: "hinglish", voice: "she" };
const writer = { data: { script: written, longer_question: "What next?", left: 2 }, error: null };

beforeEach(() => {
  invoke.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("the fact check after the writer", () => {
  it("gets their own answers and the finished script, and its repair is what they see", async () => {
    invoke
      .mockResolvedValueOnce(writer)
      .mockResolvedValueOnce({ data: { script: fixed, changed: 1 }, error: null });
    const r = await askScript(flow, lang);
    expect(invoke.mock.calls.map((c) => c[0])).toEqual(["script-flow", "script-check"]);
    expect(invoke.mock.calls[1]![1].body).toMatchObject({
      thought: flow.thought,
      answers: [{ q: "And now?", a: "Almost every day my mom feels my biceps" }],
      script: written,
      language: "hinglish",
      voice: "she",
    });
    expect(r.script!.beats[1]!.lines[0]!.text).toMatch(/^Lagbhag roz/);
    expect(r).toMatchObject({ longer_question: "What next?", left: 2 });
    expect(totalSecs(r.script!)).toBeGreaterThan(0);
  });
  it("drops a caption the check took out", async () => {
    const silent: WrittenScript = {
      title: "t",
      hooks: [],
      caption: "Not true",
      beats: [{ name: "a", t0: 0, t1: 4, lines: [], on_screen: "x", film: [] }],
    };
    const { caption: _c, ...rest } = silent;
    invoke
      .mockResolvedValueOnce({ data: { script: silent }, error: null })
      .mockResolvedValueOnce({ data: { script: rest }, error: null });
    expect((await askScript(flow, lang)).script).toEqual(rest);
  });
  it.each([
    [
      "nothing to repair",
      () => Promise.resolve({ data: { result: "all true", changed: 0 }, error: null }),
    ],
    ["an error", () => Promise.resolve({ data: null, error: new Error("500") })],
    ["no connection", () => Promise.reject(new Error("offline"))],
    [
      "an empty script",
      () => Promise.resolve({ data: { script: { ...written, beats: [] } }, error: null }),
    ],
  ])("keeps the writer's script after %s", async (_name, answer) => {
    invoke.mockResolvedValueOnce(writer).mockImplementationOnce(answer);
    expect((await askScript(flow, lang)).script).toBe(written);
  });
  it("stops waiting when the check hangs", async () => {
    vi.useFakeTimers();
    invoke.mockResolvedValueOnce(writer).mockReturnValueOnce(new Promise(() => {}));
    const r = askScript(flow, lang);
    await vi.advanceTimersByTimeAsync(25_000);
    expect((await r).script).toBe(written);
  });
  it("is not asked when the writer failed, or for Shorter and Longer", async () => {
    invoke.mockResolvedValue({
      data: { error: "limit", message: "Come back tomorrow." },
      error: null,
    });
    expect(await askScript(flow, lang)).toMatchObject({ error: "limit" });
    await askResize({ ...flow, script: written }, lang, "short", "");
    expect(invoke.mock.calls.every((c) => c[0] === "script-flow")).toBe(true);
  });
});
