import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@/lib/supabase", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/lib/landing", () => ({ logEvent: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ Link: () => null }));
vi.mock("@/components/script/SpeakButton", () => ({ SpeakButton: () => null, useCanSpeak: () => false }));
vi.mock("@/components/script/ShotList", () => ({ ShotList: () => null }));
vi.mock("@/components/script/Teleprompter", () => ({ Teleprompter: () => null }));

import { ScriptFlow } from "@/components/script/ScriptFlow";
import { askTwists, flowsStore, freshFlow, type Flow } from "@/lib/scriptFlow";
import { mineProfileStore, useLocal } from "@/lib/local";

const message = "Couldn't find a good twist. Write your own, or skip this step.";
const draft = () => freshFlow("guitar", {
  thought: "First song I learnt", extra: "Kabira",
  questions: [{ q: "What happened afterwards?", example: "", a: "Dropped my pick behind the bed." }],
});
function Harness() {
  const flow = useLocal(flowsStore)["recovery"]!;
  return <ScriptFlow flowKey="recovery" flow={flow} />;
}
function open(flow: Flow = draft()) {
  flowsStore.set({ recovery: flow });
  render(<Harness />);
}
beforeEach(() => {
  invoke.mockReset();
  mineProfileStore.set({ on_camera: "face_talking", places: [], gear: ["phone_only"], language: "english", vibe: "relatable", time: "1_hour" });
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("recovering from a failed twist suggestion", () => {
  it("reads the actual 503 message and exposes write, skip and retry without losing the draft", async () => {
    invoke.mockResolvedValue({ data: null, error: { context: { json: async () => ({ error: "ai", message }) } } });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Find my version" }));
    expect(await screen.findByRole("heading", { name: "Pick your twist" })).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("button", { name: "Try again" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Skip" })).toBeEnabled();
    expect(flowsStore.get()["recovery"]).toMatchObject({ thought: draft().thought, extra: "Kabira", questions: draft().questions, twists: [] });
    fireEvent.click(screen.getByRole("button", { name: "Write my own" }));
    fireEvent.change(screen.getByLabelText("Your version"), { target: { value: "Keep playing even when I drop the pick" } });
    expect(screen.getByRole("button", { name: "Use this twist" })).toBeEnabled();
  });
  it("skips with a null twist and keeps the existing first-line request", async () => {
    invoke.mockResolvedValueOnce({ data: { error: "ai", message }, error: null });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Find my version" }));
    await screen.findByRole("heading", { name: "Pick your twist" });
    invoke.mockResolvedValueOnce({ data: { lines: [{ text: "My first song", shape_id: "one", shape: "", handle: "", video_id: "", views: null }] }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    await waitFor(() => expect(flowsStore.get()["recovery"]?.step).toBe(2));
    expect(invoke).toHaveBeenLastCalledWith("script-flow", { body: expect.objectContaining({ mode: "lines", twist: null, thought: draft().thought, extra: "Kabira", language: "english" }) });
  });
  it.each(["refused", "limit"])("does not bypass %s", async (error) => {
    invoke.mockResolvedValue({ data: { error, message: "Please use a different idea." }, error: null });
    open();
    fireEvent.click(screen.getByRole("button", { name: "Find my version" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please use a different idea.");
    expect(flowsStore.get()["recovery"]?.step).toBe(0);
    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument();
  });
  it("releases the busy state after an unexpected rejected request", async () => {
    invoke.mockRejectedValue(new Error("offline"));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Find my version" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("What you wrote is saved here.");
    expect(screen.getByRole("button", { name: "Find my version" })).toBeEnabled();
  });
  it("preserves the server failure message in the shared caller", async () => {
    invoke.mockResolvedValue({ data: null, error: { context: { json: async () => ({ error: "ai", message }) } } });
    expect(await askTwists(draft(), { language: "english" })).toEqual({ error: "ai", message });
  });
});