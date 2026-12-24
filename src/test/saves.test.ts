import { beforeEach, describe, expect, it, vi } from "vitest";
const rpc = vi.fn();
vi.mock("@/lib/supabase", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
import { savedStore } from "@/lib/local";
import { setSaved } from "@/lib/saves";

const r = (id: string) => ({ video_id: id, handle: "a", thumbnail_url: null, reach_x: 3 });
const ids = () => savedStore.get().map((x) => x.video_id);

describe("saving a Reel", () => {
  beforeEach(() => {
    savedStore.set([]);
    rpc.mockReset().mockResolvedValue({ error: null });
  });
  it("saves once, newest first, and tells the server which way", async () => {
    await setSaved(r("1"), true, "feed");
    await setSaved(r("2"), true, "feed");
    await setSaved(r("1"), true, "feed");
    expect(ids()).toEqual(["1", "2"]);
    expect(savedStore.get()[0]?.page).toBe("style");
    await setSaved(r("1"), false, "reel");
    expect(ids()).toEqual(["2"]);
    expect(rpc).toHaveBeenLastCalledWith("set_saved", expect.objectContaining({ p_video_id: "1", p_on: false, p_from: "reel" }));
  });
  it("goes back to how it was when the server can't be reached", async () => {
    await setSaved(r("1"), true, "feed");
    rpc.mockResolvedValue({ error: { message: "offline" } });
    expect(await setSaved(r("2"), true, "feed")).toBe(false);
    expect(ids()).toEqual(["1"]);
    expect(await setSaved(r("1"), false, "feed")).toBe(false);
    expect(ids()).toEqual(["1"]);
  });
});
