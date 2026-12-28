import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WrittenScript } from "@/lib/api";
import { startScriptWith } from "@/lib/firstLook";
import { flowsStore, flowTitle, freshFlow, isStarted, keepOldDrafts, openDraft, removeFlow } from "@/lib/scriptFlow";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ supabase: { rpc } }));

const write = (k: string, thought: string) => flowsStore.update((m) => ({ ...m, [k]: { ...m[k]!, thought } }));
const script: WrittenScript = { title: "Two weeks off", hooks: [], beats: [] };

beforeEach(() => {
  flowsStore.set({});
  rpc.mockReset().mockResolvedValue({ error: null });
});

describe("drafts", () => {
  it("keeps two unfinished ideas apart", () => {
    const { k: a } = startScriptWith("Film your first poem", "poetry");
    write(a, "My nani's poem");
    const { k: b } = startScriptWith("Film your lunch", "food");
    write(b, "Dal at midnight");
    expect(a).not.toBe(b);
    expect([a, b].map((k) => flowTitle(flowsStore.get()[k]!))).toEqual(["My nani's poem", "Dal at midnight"]);
  });
  it("opens the same idea where it was left", () => {
    const { k } = startScriptWith("Film your first poem", "poetry");
    write(k, "My nani's poem");
    expect(startScriptWith("Film your first poem", "poetry").k).toBe(k);
    expect(startScriptWith("Film your first poem", "singing").k).not.toBe(k);
  });
  it("starts a new one for a new thought, and drops the ones left empty", () => {
    const a = openDraft("fitness");
    expect(openDraft("fitness")).toBe(a);
    write(a, "I missed two weeks of gym");
    const b = openDraft("fitness");
    expect(b).not.toBe(a);
    const c = openDraft("grwm");
    expect(Object.keys(flowsStore.get()).sort()).toEqual([a, c].sort());
  });
  it("gives drafts from the two old shared places their own", () => {
    flowsStore.set({ new: freshFlow("singing", { thought: "Dad's song" }), "new-other": freshFlow("other", { about: "poetry", script }), reel1: freshFlow("grwm") });
    keepOldDrafts();
    const all = flowsStore.get();
    expect(Object.keys(all).filter((k) => /^own-\d+$/.test(k))).toHaveLength(2);
    expect(all["new"] ?? all["new-other"]).toBeUndefined();
    expect(all["reel1"]).toBeDefined();
    expect(Object.values(all).filter(isStarted).map(flowTitle).sort()).toEqual(["Dad's song", "Two weeks off"]);
  });
});

describe("deleting a script", () => {
  it("brings it back and saves it again, after the delete has finished", async () => {
    flowsStore.set({ "own-1": freshFlow("fitness", { thought: "x", script, saved: true }) });
    const before = flowsStore.get()["own-1"];
    const undo = removeFlow("own-1");
    expect(flowsStore.get()).toEqual({});
    await undo();
    expect(flowsStore.get()["own-1"]).toEqual(before);
    expect(rpc.mock.calls.map((c) => c[0])).toEqual(["delete_script", "save_script"]);
  });
  it("says it isn't saved when saving it again fails", async () => {
    flowsStore.set({ "own-1": freshFlow("fitness", { script, saved: true }) });
    rpc.mockImplementation((name: string) => Promise.resolve({ error: name === "save_script" ? { message: "offline" } : null }));
    await removeFlow("own-1")();
    expect(flowsStore.get()["own-1"]?.saved).toBe(false);
  });
  it("puts it back when the delete fails", async () => {
    flowsStore.set({ "own-1": freshFlow("fitness", { script, saved: true }) });
    rpc.mockResolvedValue({ error: { message: "offline" } });
    removeFlow("own-1");
    await vi.waitFor(() => expect(flowsStore.get()["own-1"]?.saved).toBe(true));
  });
  it("doesn't call the database for a draft with no script", async () => {
    flowsStore.set({ "own-1": freshFlow("fitness", { thought: "x" }) });
    await removeFlow("own-1")();
    expect(flowsStore.get()["own-1"]?.thought).toBe("x");
    expect(rpc).not.toHaveBeenCalled();
  });
});
