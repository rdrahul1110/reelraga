import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { ReelPlayer } from "@/components/reel/ReelPlayer";
import { DeepWatch } from "@/components/style/DeepWatch";
import { Fold } from "@/components/app/Fold";
import type { DeepWatch as DW } from "@/lib/api";
import { fmtCount } from "@/lib/format";

/**
 * PRIVATE page: every Reel that has a medium watch ("Quick watch"), whether or not it is in a feed yet.
 * Opened with ?quickwatch&key=<review key> (the same key as the eval review page). Read-only.
 */
type Item = {
  video_id: string;
  handle: string;
  link: string | null;
  caption: string | null;
  duration: number | null;
  source: "backup" | "queue" | string | null;
  at: string;
  secs: number | null;
  tokens: string | null;
  kind: "music" | "spoken";
  niche: string | null;
  medium: DW | null;
  deep: DW | null;
};

export function useQuickWatchFlag() {
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.has("quickwatch")) setKey(p.get("key") ?? "");
  }, []);
  return key;
}

const FILTERS = [
  { v: "all", label: "All" },
  { v: "music", label: "Music" },
  { v: "spoken", label: "Fashion & fitness" },
  { v: "talking", label: "Talking" },
  { v: "deep", label: "Has deep watch" },
] as const;
type Filter = (typeof FILTERS)[number]["v"];

const SOURCE_LABEL: Record<string, string> = { backup: "Night backup", queue: "Queue" };

export function QuickWatchReview({ reviewKey }: { reviewKey: string }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.rpc("quick_watch_review_get", { p_key: reviewKey });
      if (error) { setErr("This review link isn't valid."); return; }
      setItems((data as Item[]) ?? []);
    })();
  }, [reviewKey]);

  const list = useMemo(() => (items ?? []).filter((i) =>
    filter === "all" ? true
    : filter === "deep" ? Boolean(i.deep)
    : filter === "talking" ? i.medium?.is_talking === true
    : i.kind === filter), [items, filter]);

  if (err) return <div className="mx-auto max-w-[430px] p-6 text-[15px] text-destructive">{err}</div>;
  if (!items) return <div className="mx-auto flex max-w-[430px] items-center gap-2 p-6 text-[15px]"><Loader2 className="size-4 animate-spin" /> Loading the Quick watches…</div>;

  const i = Math.min(idx, Math.max(0, list.length - 1));
  const item = list[i];
  const go = (n: number) => { setIdx(Math.max(0, Math.min(list.length - 1, n))); window.scrollTo(0, 0); };

  return (
    <div className="mx-auto min-h-screen max-w-[430px] bg-background px-4 pb-24 pt-4 text-foreground">
      <header className="sticky top-0 z-10 -mx-4 border-b border-border bg-background/95 px-4 pb-3 pt-2 backdrop-blur">
        <div className="flex items-baseline justify-between">
          <h1 className="text-[17px] font-bold">Quick watch review</h1>
          <span className="text-[12.5px] text-muted-foreground">{items.length} Reels</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.v} type="button" onClick={() => { setFilter(f.v); setIdx(0); }}
              className={`h-8 rounded-full px-3 text-[12.5px] font-semibold ${filter === f.v ? "bg-foreground text-background" : "bg-muted text-foreground"}`}>
              {f.label}
            </button>
          ))}
        </div>
        {list.length > 1 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {list.map((it, n) => (
              <button key={it.video_id} type="button" onClick={() => go(n)} aria-label={`Reel ${n + 1}, @${it.handle}`}
                className={`size-7 rounded-full text-[12px] font-semibold ${n === i ? "bg-pink-strong text-white" : "bg-muted text-foreground"}`}>{n + 1}</button>
            ))}
          </div>
        )}
      </header>

      {!item ? (
        <p className="mt-6 text-[14px] text-muted-foreground">No Reels in this filter yet.</p>
      ) : (
        <div key={item.video_id} className="mt-4 space-y-4">
          <div className="rounded-2xl bg-pink-soft p-4">
            <p className="text-[12.5px] font-semibold uppercase tracking-wide text-pink-strong">
              Reel {i + 1} of {list.length} · {item.kind === "music" ? "music" : item.niche ?? "talking"}{item.duration ? ` · ${item.duration}s` : ""}
            </p>
            <p className="mt-1 text-[17px] font-bold">@{item.handle}</p>
            {item.caption && <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{item.caption}</p>}
            <p className="mt-2 text-[12px] text-muted-foreground">
              {SOURCE_LABEL[item.source ?? ""] ?? item.source ?? ""}{item.secs != null ? ` · analysed in ${item.secs}s` : ""}{item.tokens ? ` · ${fmtCount(Number(item.tokens))} tokens` : ""}
              {" · "}{new Date(item.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>

          <ReelPlayer
            link={item.link}
            handle={item.handle}
            poster={<div className="mx-auto grid aspect-[9/16] h-[46vh] max-h-[420px] place-items-center rounded-2xl bg-secondary text-[13px] text-muted-foreground">Tap ▶ to watch here</div>}
          />
          {item.link && (
            <a href={item.link} target="_blank" rel="noreferrer" className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-foreground text-[15px] font-semibold text-background">
              Open on Instagram <ExternalLink className="size-4" />
            </a>
          )}

          {item.medium ? <DeepWatch dw={item.medium} /> : <p className="text-[14px] text-muted-foreground">No Quick watch result.</p>}

          {item.deep && (
            <Fold title="Compare: deep watch" summary="The full analysis of the same Reel">
              <DeepWatch dw={item.deep} />
            </Fold>
          )}

          <div className="flex gap-2">
            <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border border-border text-[15px] font-semibold disabled:opacity-40">
              <ChevronLeft className="size-4" /> Previous
            </button>
            <button type="button" disabled={i >= list.length - 1} onClick={() => go(i + 1)} className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl bg-pink-strong text-[15px] font-semibold text-white disabled:opacity-40">
              Next <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
