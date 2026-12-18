import { useCallback } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { logFeedback, type Counts, type Feedback, type FeedResponse, type ReelDetail } from "./api";
import { attemptsStore, profileStore, savedStore } from "./local";

/** What a reaction needs to know about a Reel, wherever it is shown. */
export interface ReelRef {
  video_id: string;
  handle: string;
  thumbnail_url: string | null;
  reach_x: number | null;
  link: string;
  mine: Feedback[];
  counts: Counts;
}

const COUNTED: readonly Feedback[] = ["love", "made_one", "cant_sing", "saved"];

/** Reactions toggle: tapping one you already gave takes it back. */
export function applyToggle(mine: Feedback[], counts: Counts, kind: Feedback) {
  const on = !mine.includes(kind);
  const nextMine = on ? [...mine, kind] : mine.filter((m) => m !== kind);
  const nextCounts = { ...counts };
  if (COUNTED.includes(kind)) {
    const k = kind as keyof Counts;
    nextCounts[k] = Math.max(0, (counts[k] ?? 0) + (on ? 1 : -1));
  }
  return { on, mine: nextMine, counts: nextCounts };
}

function patchCaches(qc: QueryClient, id: string, mine: Feedback[], counts: Counts, hiddenDelta = 0) {
  qc.setQueriesData<FeedResponse>({ queryKey: ["feed"] }, (d) => {
    if (!d || !d.items.some((i) => i.video_id === id)) return d;
    return {
      ...d,
      hidden_not_my_style: Math.max(0, (d.hidden_not_my_style ?? 0) + hiddenDelta),
      items: d.items.map((i) => (i.video_id === id ? { ...i, mine, counts } : i)),
    };
  });
  qc.setQueriesData<ReelDetail>({ queryKey: ["reel", id] }, (d) => (d ? { ...d, mine, counts } : d));
}

function syncLocalLists(reel: ReelRef, mine: Feedback[]) {
  // The Plan tab lists Reels saved to shoot ("Shoot later"), not every Reel someone loved.
  const keep = mine.includes("saved");
  savedStore.update((list) => {
    const rest = list.filter((r) => r.video_id !== reel.video_id);
    if (!keep) return rest;
    const existing = list.find((r) => r.video_id === reel.video_id);
    return existing
      ? list
      : [
          { video_id: reel.video_id, handle: reel.handle, thumbnail_url: reel.thumbnail_url, reach_x: reel.reach_x, link: reel.link },
          ...rest,
        ];
  });
  const made = mine.includes("made_one");
  attemptsStore.update((list) => {
    const has = list.some((a) => a.video_id === reel.video_id);
    if (made && !has)
      return [
        { video_id: reel.video_id, date: new Date().toISOString(), handle: reel.handle, thumbnail_url: reel.thumbnail_url },
        ...list,
      ];
    if (!made && has) return list.filter((a) => a.video_id !== reel.video_id);
    return list;
  });
}

/** Optimistic reaction toggle, reconciled with the counts the server returns. */
export function useReact() {
  const qc = useQueryClient();
  return useCallback(
    async function react(reel: ReelRef, kind: Feedback, opts: { silent?: boolean } = {}): Promise<void> {
      const next = applyToggle(reel.mine, reel.counts, kind);
      const hiddenDelta = kind === "not_my_style" ? (next.on ? 1 : -1) : 0;
      patchCaches(qc, reel.video_id, next.mine, next.counts, hiddenDelta);
      syncLocalLists(reel, next.mine);

      if (next.on && !opts.silent) {
        if (kind === "not_my_style") {
          toast("Hidden. We'll show fewer like this", {
            action: {
              label: "Undo",
              onClick: () => void react({ ...reel, mine: next.mine, counts: next.counts }, "not_my_style", { silent: true }),
            },
          });
        } else if (kind === "cant_sing") toast("Got it — we'll lean to easier songs");
        else if (kind === "made_one") toast("Nice! We'll ask how it did in 3 days");
        else if (kind === "saved") toast("Saved");
      }

      try {
        const res = await logFeedback(reel.video_id, kind, profileStore.get());
        patchCaches(qc, reel.video_id, res.mine, res.counts);
        syncLocalLists(reel, res.mine);
      } catch {
        patchCaches(qc, reel.video_id, reel.mine, reel.counts, -hiddenDelta);
        syncLocalLists(reel, reel.mine);
        toast.error("That didn't save. Check your connection and try again.");
      }
    },
    [qc],
  );
}
