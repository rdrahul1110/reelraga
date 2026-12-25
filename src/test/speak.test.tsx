import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { addSpoken, SpeakButton } from "@/components/script/SpeakButton";

const hearRecording = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ hearRecording }));

const w = window as unknown as Record<string, unknown>;
let r: Record<string, any> = {};
const TAP = "Say it instead of typing", STOP = "Stop listening";
function Box() { const [t, setT] = useState("Hi"); return <><input aria-label="box" value={t} onChange={(e) => setT(e.target.value)} /><SpeakButton value={t} max={40} onChange={setT} /></>; }
const box = () => (screen.getByLabelText("box") as HTMLInputElement).value;
const hear = (t: string) => act(() => r["onresult"]({ results: [[{ transcript: t }]] }));
beforeEach(() => {
  vi.useFakeTimers();
  w["webkitSpeechRecognition"] = class { start = vi.fn(); stop = vi.fn(); abort = vi.fn(); constructor() { r = this as unknown as Record<string, any>; } };
});
afterEach(() => { cleanup(); vi.useRealTimers(); delete w["webkitSpeechRecognition"]; });

it("adds what was heard after what was typed, within the limit", () => {
  expect(addSpoken("", " gym at 5 ", 600)).toBe("gym at 5");
  expect(addSpoken("I go ", "at 5", 600)).toBe("I go at 5");
  expect(addSpoken("abc", "defgh", 6)).toBe("abc de");
});
it("shows no mic where the browser can't listen", () => {
  delete w["webkitSpeechRecognition"];
  render(<Box />);
  expect(screen.queryByRole("button")).toBeNull();
});
it("unfinished results fill the box while talking, without repeating words", () => {
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: TAP }));
  expect(r["interimResults"]).toBe(true);
  hear("roz"); hear("roz gym"); hear("roz gym jaata hoon");
  expect(box()).toBe("Hi roz gym jaata hoon");
});
it("stops on tap even if the browser never says it ended, and late words before that still count", () => {
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: TAP }));
  fireEvent.click(screen.getByRole("button", { name: STOP }));
  hear("last words");
  expect(box()).toBe("Hi last words");
  act(() => { vi.advanceTimersByTime(1600); });
  expect(screen.getByRole("button", { name: TAP })).toBeTruthy();
});
it("doesn't listen forever in silence", () => {
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: TAP }));
  act(() => { vi.advanceTimersByTime(9100); });
  expect(screen.getByRole("button", { name: TAP })).toBeTruthy();
  expect(box()).toBe("Hi");
});
it("keeps what they type while the mic is on", () => {
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: TAP }));
  hear("one");
  fireEvent.change(screen.getByLabelText("box"), { target: { value: "Hello" } });
  hear("two");
  expect(box()).toBe("Hello two");
});

it("iPhone: records, sends it, and works again a second time", async () => {
  vi.useRealTimers();
  const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (iPhone; CPU iPhone OS 18_7) CriOS/140");
  const stopTrack = vi.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] })) } });
  w["MediaRecorder"] = class {
    state = "inactive"; mimeType = "audio/mp4"; ondataavailable: any; onstop: any;
    start() { this.state = "recording"; }
    stop() { this.state = "inactive"; this.ondataavailable({ data: new Blob(["x"]) }); void this.onstop(); }
  };
  render(<Box />);
  for (const [said, now] of [["roz gym", "Hi roz gym"], ["phir se", "Hi roz gym phir se"]] as const) {
    hearRecording.mockResolvedValueOnce({ text: said });
    fireEvent.click(screen.getByRole("button", { name: TAP }));
    fireEvent.click(await screen.findByRole("button", { name: STOP }));
    await screen.findByRole("button", { name: TAP });
    expect(box()).toBe(now);
  }
  expect(stopTrack).toHaveBeenCalledTimes(2);
  ua.mockRestore(); delete w["MediaRecorder"];
});
