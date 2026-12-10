import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, ExternalLink, GitCompareArrows, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtCount, fmtReach } from "@/lib/format";
import { acceptMission, myTwinsQuery, type IgTwin } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/twins")({
  head: () => ({ meta: [{ title: "Twin Reels — Riyaz.ai" }] }),
  component: Twins,
});

function Twins() {
  const q = useQuery(myTwinsQuery);
  const t = q.data;
  const twins = t?.twins ?? [];
  return (
    <>
      <AppHeader back title="Twin Reels" />
      <main className="space-y-6 px-5 pb-28 pt-5">
        <section>
          <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
            <GitCompareArrows className="size-4" aria-hidden /> Theirs broke out, yours didn't
          </p>
          <h1 className="mt-1 text-[24px] font-extrabold leading-tight">Almost the same Reel. Very different result.</h1>
          <p className="mt-1.5 text-[14px] text-muted-foreground">
            Each of these is one of your quieter Reels next to a breakout by a guitar creator that used the same kind of song, part and setup. Only the
            differences that matter make the list.
          </p>
        </section>
        {q.isPending ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : q.isError ? (
          <div className="space-y-3 rounded-2xl bg-secondary p-4 text-[14px]">
            <p>We couldn't load your twin Reels just now.</p>
            <button type="button" onClick={() => void q.refetch()} className={secondaryButton}>
              Try again
            </button>
          </div>
        ) : !t?.ready || twins.length === 0 ? (
          <p className="rounded-2xl bg-secondary p-4 text-[14px]">No close twins yet. As we add more creators like you, matches will appear here.</p>
        ) : (
          twins.map((tw) => <TwinCard key={tw.mine.ig_media_id} tw={tw} />)
        )}
        <Link to="/connect/me" className={secondaryButton}>
          Back to my plan
        </Link>
      </main>
    </>
  );
}

function Side({ label, thumb, href, top, bottom, strong }: { label: string; thumb: string | null; href: string | null; top: string; bottom: string; strong?: boolean }) {
  return (
    <a href={href ?? undefined} target="_blank" rel="noreferrer" className="block">
      <p className={`mb-1 text-[11px] font-bold uppercase tracking-wider ${strong ? "text-primary-strong" : "text-muted-foreground"}`}>{label}</p>
      <div className={`relative h-52 overflow-hidden rounded-2xl bg-secondary ${strong ? "shadow-ig ring-2 ring-ig-pink" : ""}`}>
        {thumb ? <img src={thumb} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : null}
        <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-black/50 text-white">
          <ExternalLink className="size-3.5" aria-hidden />
        </span>
      </div>
      <p className="mt-1.5 text-[15px] font-extrabold tabular-nums">{top}</p>
      <p className={`text-[12px] font-bold ${strong ? "text-opportunity-strong" : "text-muted-foreground"}`}>{bottom}</p>
    </a>
  );
}

function TwinCard({ tw }: { tw: IgTwin }) {
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(false);
  const remake = async () => {
    setBusy(true);
    try {
      const title = `Remake: ${(tw.mine.caption ?? "this Reel").split("\n")[0]?.slice(0, 60)}`;
      await acceptMission(`remake:${tw.mine.ig_media_id}`, title, tw.diffs.map((d) => d.fix).join(" · "), tw.mine.ig_media_id);
      setTaken(true);
      toast("Saved. Post the remake and we'll compare it 72 hours later.");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="space-y-4 rounded-3xl border border-border bg-card p-4">
      <div className="grid grid-cols-2 gap-3">
        <Side label="Yours" thumb={tw.mine.thumb} href={tw.mine.permalink} top={`${fmtCount(tw.mine.views)} views`} bottom={`${fmtReach(tw.mine.x_usual)} your usual`} />
        <Side
          label={`@${tw.theirs.handle}`}
          thumb={tw.theirs.thumb}
          href={tw.theirs.permalink}
          top={`${fmtCount(tw.theirs.views)} views`}
          bottom={tw.theirs.x_usual ? `${fmtReach(tw.theirs.x_usual)} their usual` : "Breakout"}
          strong
        />
      </div>

      {tw.same.length ? (
        <div>
          <p className="text-[12px] font-bold text-muted-foreground">Same as theirs</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {tw.same.slice(0, 6).map((s) => (
              <span key={s} className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[12px] font-semibold">
                <Check className="size-3.5 text-opportunity-strong" aria-hidden /> {s}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="space-y-2">
        <p className="text-[15px] font-extrabold">What was different</p>
        {tw.diffs.slice(0, 3).map((d) => (
          <div key={d.field} className="rounded-2xl bg-secondary p-3.5">
            <p className="text-[12px] font-bold text-muted-foreground">{d.label}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[14px]">
              <span className="text-muted-foreground line-through decoration-1">{d.mine}</span>
              <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
              <b>{d.theirs}</b>
            </p>
            <p className="mt-1 text-[12px] text-muted-foreground">{d.why}</p>
            <p className="mt-2 text-[13px] font-semibold">Fix: {d.fix}</p>
          </div>
        ))}
      </div>

      {taken ? (
        <p className="flex items-center justify-center gap-1.5 rounded-xl bg-opportunity-soft p-3 text-[14px] font-bold text-opportunity-strong">
          <Check className="size-4" aria-hidden /> Remake saved to your plan
        </p>
      ) : (
        <button type="button" onClick={() => void remake()} disabled={busy} className={igButton}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <RefreshCw className="size-5" aria-hidden />} Remake this one
        </button>
      )}
    </article>
  );
}
