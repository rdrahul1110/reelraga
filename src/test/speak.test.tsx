import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, act } from "@testing-library/react";
import { useState } from "react";
import { addSpoken, SpeakButton } from "@/components/script/SpeakButton";

const w = window as unknown as Record<string, unknown>;
afterEach(() => { cleanup(); delete w["webkitSpeechRecognition"]; });
function Box() { const [t, setT] = useState("Hi"); return <><p>{t}</p><SpeakButton onText={(h) => setT((x) => addSpoken(x, h, 20))} /></>; }

it("adds what was heard after what was typed, within the limit", () => {
  expect(addSpoken("", " gym at 5 ", 600)).toBe("gym at 5");
  expect(addSpoken("I go ", "at 5", 600)).toBe("I go at 5");
  expect(addSpoken("abc", "defgh", 6)).toBe("abc de");
});
it("shows no mic where the browser can't listen", () => {
  render(<Box />);
  expect(screen.queryByRole("button")).toBeNull();
});
it("listens on tap, fills the box, and stops on the second tap", () => {
  let r: Record<string, unknown> = {};
  const start = vi.fn(), stop = vi.fn();
  w["webkitSpeechRecognition"] = class { start = start; stop = stop; abort = vi.fn(); constructor() { r = this as unknown as Record<string, unknown>; } };
  render(<Box />);
  fireEvent.click(screen.getByRole("button", { name: "Say it instead of typing" }));
  expect(start).toHaveBeenCalled();
  act(() => (r["onresult"] as (e: unknown) => void)({ results: [[{ transcript: "roz gym" }]] }));
  expect(screen.getByText("Hi roz gym")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Stop listening" }));
  expect(stop).toHaveBeenCalled();
  act(() => (r["onend"] as () => void)());
  expect(screen.getByRole("button", { name: "Say it instead of typing" })).toBeTruthy();
});
