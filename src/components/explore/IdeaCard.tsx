import { useNavigate } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, ExternalLink } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { fmtCount, fmtReach } from "@/lib/format";
import { startScriptWith } from "@/lib/firstLook";
import { logEvent } from "@/lib/landing";
import { useSaveIdea, type SavedIdea } from "@/lib/saves";

/** The idea under one Reel, the question that makes it theirs, and two things to do with it: keep it, or write it now. */
export function IdeaCard({ idea: x, cover, views, times, from }: { idea: SavedIdea; cover?: string | null | undefined; views?: number | undefined; times?: number | undefined; from: "compare" | "ideas" }) {
  const navigate = useNavigate();
  const { saved, toggle } = useSaveIdea(x);
  return (
    <li className="rounded-2xl border border-border bg-card p-4">
      <a href={x.link} target="_blank" rel="noreferrer" onClick={() => logEvent("named_open", { handle: x.handle })} className="flex min-h-11 items-center gap-3">
        {cover && (
          <span className="block aspect-[9/16] w-10 shrink-0 overflow-hidden rounded-lg bg-secondary">
            <Cover src={cover} alt="" />
          </span>
        )}
        <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-muted-foreground">
          <span className="block truncate">From @{x.handle}'s Reel</span>
          {views != null && <span className="block tabular-nums">{fmtCount(views)} views{times ? `, ${fmtReach(times)} their usual` : ""}</span>}
        </span>
        <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-label="Watch on Instagram" />
      </a>
      <h3 className="mt-1.5 text-balance text-[19px] font-extrabold leading-snug tracking-tight">{x.idea}</h3>
      <p className="mt-2.5 rounded-xl bg-secondary px-3.5 py-3 text-[15px] leading-snug">
        <span className="block text-[12.5px] text-muted-foreground">Your version</span>
        {x.yours}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => void toggle().then((on) => on && logEvent("idea_save", { from }))}
          className={`inline-flex min-h-12 items-center justify-center gap-1.5 rounded-xl border text-[14.5px] font-bold active:scale-[0.99] ${saved ? "border-pink-strong bg-pink-soft text-pink-strong" : "border-foreground/40 bg-card"}`}
        >
          {saved ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          {saved ? "Saved" : "Save idea"}
        </button>
        <button
          type="button"
          onClick={() => {
            logEvent("idea_script", { from });
            void navigate({ to: "/script/new", search: startScriptWith(`${x.idea}. ${x.yours}`, x.about ?? "general", `An idea from @${x.handle}'s Reel`) });
          }}
          className="min-h-12 rounded-xl bg-ig-gradient text-[14.5px] font-bold text-primary-foreground active:scale-[0.99]"
        >
          Write script
        </button>
      </div>
    </li>
  );
}
