import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { hookTemplatesQuery, type HookKind, type HookTemplate } from "@/lib/api";
import { fmtVsFollowers } from "@/lib/format";
import { RephraseSheet } from "./Hooks";

/** Inside a shot plan: the top 3 hook (or caption) patterns for this niche, each with "Make mine". */
export function HookPicker({ niche, kind, song, className = "" }: { niche: string; kind: HookKind; song?: string | null; className?: string }) {
  const q = useQuery(hookTemplatesQuery(niche, kind, 3));
  const [making, setMaking] = useState<HookTemplate | null>(null);
  const list = q.data ?? [];
  if (!list.length) return null;
  return (
    <div className={`rounded-lg bg-secondary/70 p-2.5 ${className}`}>
      <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">{kind === "screen" ? "Hooks that worked" : "Captions that worked"}</p>
      <ul className="mt-1.5 space-y-1.5">
        {list.map((t) => (
          <li key={t.rank} className="flex items-center gap-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-semibold">“{t.template}”</span>
              {t.example_reach != null && <span className="block text-[11px] text-muted-foreground">Worked for a Reel at {fmtVsFollowers(t.example_reach)}</span>}
            </span>
            <button type="button" onClick={() => setMaking(t)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-card px-2.5 text-[12px] font-bold text-primary-strong">
              <Sparkles className="size-3.5" aria-hidden /> Make mine
            </button>
          </li>
        ))}
      </ul>
      <Link to="/ideas" className="mt-1.5 inline-flex min-h-8 items-center text-[12px] font-semibold text-muted-foreground underline-offset-2 hover:underline">
        See all hooks & captions
      </Link>
      <RephraseSheet key={making ? making.rank : "none"} niche={niche} kind={kind} t={making} song={song ?? undefined} onClose={() => setMaking(null)} />
    </div>
  );
}
