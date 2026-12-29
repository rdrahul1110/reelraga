import assert from "node:assert/strict";
import { test } from "vitest";
import { canCompleteShot, estimatedSecondsLabel, guidedSeconds, isTextCard, nextUnfinished, prepareGuidedPlan, readGuideProgress, setShotStatus } from "../lib/guidedShoot";

const shot = (n: number, patch: Record<string, unknown> = {}) => ({
  n, say: ["My exact words."], setup: "A", action: "Look at the lens.", size: "close", angle: "eye",
  t0: n * 3, t1: n * 3 + 3, check: "Face visible.", ...patch,
});
const board = (patch: Record<string, unknown> = {}) => ({
  shots: [shot(1), shot(2, { setup: "B" }), shot(3)],
  setups: [{ id: "A", place: "Desk", phone: "Eye level", props: [] }, { id: "B", place: "Window" }],
  shoot_order: [{ setup: "A", shots: [1, 3] }, { setup: "B", shots: [2] }],
  ...patch,
});

test("uses filming order without changing Reel order or exact words", () => {
  const input = board();
  const before = JSON.stringify(input);
  const plan = prepareGuidedPlan(input)!;
  assert.deepEqual(plan.order, [1, 3, 2]);
  assert.deepEqual(plan.board.shots.map((s) => s.n), [1, 2, 3]);
  assert.deepEqual(plan.board.shots[0]!.say, ["My exact words."]);
  assert.equal(JSON.stringify(input), before);
  assert.equal(plan.orderFallback, false);
  assert.equal(plan.previewReady, true);
});

test("missing, duplicate, unknown or omitted ordering entries do not lose shots", () => {
  const plan = prepareGuidedPlan(board({ shoot_order: [{ shots: [3, 3, 999, "1"] }, null] }))!;
  assert.deepEqual(plan.order, [3, 1, 2]);
  assert.equal(plan.orderFallback, true);
  assert.deepEqual(prepareGuidedPlan(board({ shoot_order: null }))!.order, [1, 2, 3]);
});

test("missing or ambiguous board and wholly unactionable instructions cannot start", () => {
  for (const input of [null, {}, { shots: [] }, { shots: [shot(1), shot(1)] }, { shots: [shot(0)] }, { shots: [{ n: 1 }] }]) {
    assert.equal(prepareGuidedPlan(input), null);
  }
});

test("sparse data stays usable without inventing dialogue, settings, time or instructions", () => {
  const plan = prepareGuidedPlan({ shots: [shot(1, { say: null, t0: null, t1: null, setup: "X" }), { n: 2 }] })!;
  assert.deepEqual(plan.board.setups, []);
  assert.deepEqual(plan.dialogueKnown, []);
  assert.equal(plan.seconds[1], null);
  assert.equal(plan.seconds[2], null);
  assert.equal(plan.previewReady, false);
  assert.equal(canCompleteShot(plan.board.shots[0]!), true);
  assert.equal(canCompleteShot(plan.board.shots[1]!), false);
  assert.deepEqual(setShotStatus(plan, readGuideProgress(plan, null), 2, "done").done, []);
});

test("genuine silent shots and text cards are distinct; only valid estimates are shown", () => {
  const plan = prepareGuidedPlan({ shots: [shot(1, { say: [], action: "Show the notebook." }), shot(2, { say: [], action: "", layout: "text_card", on_screen: "Start small." })] })!;
  assert.deepEqual(plan.dialogueKnown, [1, 2]);
  assert.equal(isTextCard(plan.board.shots[0]!), false);
  assert.equal(isTextCard(plan.board.shots[1]!), true);
  assert.equal(canCompleteShot(plan.board.shots[1]!), true);
  assert.equal(canCompleteShot({ ...plan.board.shots[1]!, on_screen: "", action: "Make a card." }), false);
  assert.equal(estimatedSecondsLabel(guidedSeconds(plan, 1, null)), "~3.0s");
  assert.equal(estimatedSecondsLabel(guidedSeconds(plan, 1, [{ n: 1, dur: 4, url: "blob:test" }])), "~4.3s");
  assert.equal(estimatedSecondsLabel(null), null);
  assert.equal(estimatedSecondsLabel(Infinity), null);
});

test("progress is idempotent; skips are not completions and retakes reopen shots", () => {
  const plan = prepareGuidedPlan(board())!;
  let p = readGuideProgress(plan, null);
  p = setShotStatus(plan, p, 1, "done");
  p = setShotStatus(plan, p, 1, "done");
  p = setShotStatus(plan, p, 3, "skip");
  assert.deepEqual(p.done, [1]);
  assert.deepEqual(p.skipped, [3]);
  assert.equal(nextUnfinished(plan, p), 3);
  p = setShotStatus(plan, p, 1, "skip");
  assert.deepEqual(p.done, [1]);
  p = setShotStatus(plan, p, 3, "done");
  p = setShotStatus(plan, p, 2, "done");
  assert.equal(nextUnfinished(plan, p), null);
  p = setShotStatus(plan, p, 3, "retake");
  assert.equal(nextUnfinished(plan, p), 3);
  assert.deepEqual(p.skipped, []);
});

test("saved progress is sanitized and invalidated when filming instructions change", () => {
  const plan = prepareGuidedPlan(board())!;
  const stored = { ...readGuideProgress(plan, null), done: [1, 1, 999], skipped: [1, 3], active: 3 };
  const restored = readGuideProgress(plan, stored);
  assert.deepEqual(restored.done, [1]);
  assert.deepEqual(restored.skipped, [3]);
  assert.equal(restored.active, 3);
  const regenerated = prepareGuidedPlan(board({ shots: [shot(1, { action: "Use a different phone position." }), shot(2), shot(3)] }))!;
  assert.notEqual(regenerated.version, plan.version);
  assert.deepEqual(readGuideProgress(regenerated, stored).done, []);
  assert.equal(prepareGuidedPlan(board({ left: 1, tokens: 500 }))!.version, plan.version);
});

test("voice timing remains optional; malformed estimates do not yield NaN", () => {
  const plan = prepareGuidedPlan({ shots: [shot(1, { t0: NaN, t1: Infinity, say: ["One two three."] }), shot(2, { t0: null, t1: null, say: [] })] })!;
  assert.equal(plan.seconds[1], 1.5);
  assert.equal(plan.seconds[2], null);
  assert.equal(guidedSeconds(plan, 2, [{ n: 2, url: "bad", dur: NaN }]), null);
});
