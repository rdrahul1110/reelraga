import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ShotList, type ShotSource } from "@/components/script/ShotList";
import { guidedShootStore } from "@/lib/local";
import { filmingSteps, type ShotBoard } from "@/lib/shotList";

const shot = { n: 1, t0: 0, t1: 4, beat_name: "The start", say: ["Kal se pakka."], pause_after: 0, setup: "A", size: "close", angle: "eye", layout: "full", inset: "", action: "Hold up your shoes for 2 seconds.", on_screen: "Kal se", feel: "tired", text_pos: "bottom", cut: "start", breakout_did: "Opens on the shoes.", why: "Everyone knows it.", check: "Done right if both shoes are in frame.", words: 3 };
const board = {
  shots: [shot, { ...shot, n: 2, t0: 4, t1: 6, say: [], words: 0, on_screen: "", action: "Put the shoes down.", breakout_did: "" }],
  setups: [{ id: "A", place: "bedroom", phone: "On a shelf", light: "Face the window.", props: [], wear: "" }],
  shoot_order: [{ setup: "A", shots: [1, 2] }], inset_list: [], retake_tips: [], total: 6,
} as unknown as ShotBoard;
const show = (from: ShotSource) => render(<ShotList from={from} listKey="k" videoId="1" board={board} stale={false} busy={false} error={null} onMake={() => {}} />);
afterEach(() => { cleanup(); guidedShootStore.set({}); });

it("a script from a Reel shows that Reel and what it did", () => {
  show({ video_id: "1", handle: "someone" });
  expect(screen.getByText("@someone's Reel")).toBeTruthy();
  expect(screen.getAllByText("In @someone's Reel:")).toHaveLength(1);
});
it("a script from their own idea shows the idea and no Reel", () => {
  const { container } = show({ idea: "I always say Monday" });
  expect(screen.getByText("I always say Monday")).toBeTruthy();
  expect(container.querySelector("img")).toBeNull();
  expect(container.textContent).not.toContain("Opens on the shoes.");
});
it("a silent shot has no line and no way of saying it", () => {
  show({ idea: "" });
  expect(screen.getAllByText("tired")).toHaveLength(1);
  expect(screen.getByRole("heading", { name: "Put the shoes down." })).toBeTruthy();
});
it("one full stop after the light", () => {
  expect(filmingSteps(board, (z) => z)[0]!.detail).toBe("Face the window. Do every take below without moving the phone.");
});

it("guides the creator one shot at a time and resumes skipped work without marking it done", () => {
  show({ idea: "My idea" });
  fireEvent.click(screen.getByRole("button", { name: "Start guided shooting" }));
  let dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/Reel shot 1/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Mark as filmed & next" }));
  expect(within(dialog).getByText(/Reel shot 2/)).toBeTruthy();
  expect(within(dialog).getByText("No dialogue")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Skip for now" }));
  expect(within(dialog).getByText("You still have shots to film")).toBeTruthy();
  expect(within(dialog).getByText("1 of 2 completed")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Save for later" }));
  fireEvent.click(screen.getByRole("button", { name: "Resume shooting" }));
  dialog = screen.getByRole("dialog");
  expect(within(dialog).getByText(/Reel shot 2/)).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: "Mark as filmed & next" }));
  expect(within(dialog).getByText("All shots marked ready!")).toBeTruthy();
  fireEvent.click(within(dialog).getByRole("button", { name: /1.*The start.*Filming step 1/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: "Mark for retake" }));
  expect(within(dialog).getByText("1 of 2 completed")).toBeTruthy();
});

it("blocks outdated and ambiguous shot lists before guided shooting", () => {
  const props = { from: { idea: "My idea" }, listKey: "bad", videoId: "1", board, busy: false, error: null, onMake: () => {} };
  const { rerender } = render(<ShotList {...props} stale />);
  expect(screen.getByRole("button", { name: "Update my shot list" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Start guided shooting" })).toBeNull();
  rerender(<ShotList {...props} stale={false} board={{ ...board, shots: [shot, shot] }} />);
  expect(screen.getByRole("button", { name: "Retry shot list" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Start guided shooting" })).toBeNull();
});
