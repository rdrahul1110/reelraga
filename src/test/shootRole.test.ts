import { expect, it } from "vitest";
import { roleForReel } from "@/lib/shootPlan";

const reel = (voice: string | null, instrument: string | null) => ({ how_it_was_made: { voice, instrument, backing: null, setting: null, lighting: null, text_style: null, first_3s_text: null } });
it("gives a singer a singing plan even when the Reel has a guitar in it", () => {
  const r = reel("A male voice over an acoustic guitar.", "guitar");
  expect(roleForReel(r, "singing")).toBe("singer");
  expect(roleForReel(r, "guitar")).toBe("guitarist");
  expect(roleForReel(r)).toBe("guitarist");
  expect(roleForReel(reel("No vocals, only guitar.", "guitar"), "singing")).toBe("guitarist");
  expect(roleForReel(reel("Soft female voice", null), "singing")).toBe("singer");
});
