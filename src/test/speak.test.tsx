import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { addSpoken, SpeakButton } from "@/components/script/SpeakButton";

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
it("iPhone: unfinished results fill the box while talking, without repeating words", () => {
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: TAP }));
  expect(r["interimResults"]).toBe(true);
  hear("roz"); hear("roz gym"); hear("roz gym jaata hoon");
  expect(box()).toBe("Hi roz gym jaata hoon");
});
it("iPhone: stops on tap even if the phone never says it ended, and late words before that still count", () => {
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
