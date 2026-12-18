import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { reelHooksQuery, type ReelHook } from "@/lib/api";
import { RephraseSheet } from "./Hooks";

/** On "Why it worked": the hook / caption pattern this Reel used, with "Make my version". Hidden when it used none. */
export function ReelHooks({ videoId, song }: { videoId: string; song?: string | null }) {
  const q = useQuery(reelHooksQuery(videoId));
  const [making, setMaking] = useState<ReelHook | null>(null);
  const list = q.data ?? [];
  if (!list.length) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="text-[15px] font-bold">The words that worked</h2>
      <ul className="mt-2 space-y-2.5">
        {list.map((h) => (
          <li key={`${h.kind}-${h.rank}`}>
            <p className="text-[11.5px] font-bold uppercase tracking-wide text-muted-foreground">{h.kind === "screen" ? "Text on screen" : "Caption"} · {h.name}</p>
            <p className="text-[14px] font-semibold leading-snug">Pattern: “{h.template}”</p>
            <button type="button" onClick={() => setMaking(h)} className="mt-1.5 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary-soft px-3 text-[13px] font-bold text-primary-strong">
              <Sparkles className="size-4" aria-hidden /> Make my version
            </button>
          </li>
        ))}
      </ul>
      <RephraseSheet key={making ? `${making.kind}-${making.rank}` : "none"} niche={making?.niche ?? "singing"} kind={making?.kind ?? "screen"} t={making} song={song ?? undefined} onClose={() => setMaking(null)} />
    </section>
  );
}
