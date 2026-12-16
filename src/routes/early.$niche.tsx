import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Eye, Sparkles } from "lucide-react";
import { LogoMark } from "@/components/app/Logo";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { JoinForm } from "@/components/waitlist/JoinForm";
import { earlyLookQuery } from "@/lib/api";
import { fmtCount, humanise, lifestyleFinding } from "@/lib/format";
import { landingNicheStore, logEvent, openFreeApp } from "@/lib/landing";

export const Route = createFileRoute("/early/$niche")({
  head: ({ params }) => ({
    meta: [{ title: `${params.niche === "grwm" ? "GRWM" : "Fashion"} Reels that work · early look · Riyaz.ai` }],
  }),
  component: EarlyLookPage,
});

function EarlyLookPage() {
  const { niche: raw } = Route.useParams();
  const niche = raw === "grwm" ? "grwm" : "fashion";
  const label = niche === "grwm" ? "GRWM" : "Fashion";
  const q = useQuery(earlyLookQuery(niche));
  const navigate = useNavigate();
  const d = q.data;

  useEffect(() => {
    // Keep the sign-up category in step with the page they came to.
    if (landingNicheStore.get() !== niche) landingNicheStore.set(niche);
    logEvent("early_look_view", { niche });
  }, [niche]);

  const findings = (d?.findings ?? []).map(lifestyleFinding).filter((x): x is string => Boolean(x));

  return (
    <main className="px-4 pb-16 pt-4">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-[14px] font-semibold text-muted-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Back
        </Link>
        <span className="flex items-center gap-1.5">
          <LogoMark className="size-6" />
          <span className="text-[15px] font-extrabold">Riyaz.ai</span>
        </span>
      </div>

      <p className="mt-5 inline-flex rounded-full bg-primary-soft px-3 py-1 text-[12px] font-bold text-primary-strong">Early look</p>
      <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-tight">What's working in {label} Reels right now</h1>
      {d && (
        <p className="mt-1.5 text-[13.5px] leading-snug text-muted-foreground tabular-nums">
          From {fmtCount(d.reels_studied)} recent Reels by {fmtCount(d.creators)} {label.toLowerCase()} creators. Early data: it grows every week.
        </p>
      )}

      {q.isError && !d && <div className="mt-4"><ErrorState what="the early look" onRetry={() => void q.refetch()} /></div>}
      {!d && !q.isError && <div className="mt-4"><CardSkeletons count={2} /></div>}

      <button
        type="button"
        onClick={() => {
          logEvent("try_click", { niche });
          void navigate({ to: openFreeApp(niche) });
        }}
        className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-ig-gradient text-[15px] font-bold text-primary-foreground shadow-ig"
      >
        Open the {label} feed, free
      </button>

      {findings.length > 0 && (
        <section className="mt-5 rounded-2xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-[16px] font-bold">
            <Sparkles className="size-4 text-pink-strong" aria-hidden /> Patterns so far
          </h2>
          <ul className="mt-2.5 space-y-2">
            {findings.map((f) => (
              <li key={f} className="text-[14px] leading-snug">
                {f}
              </li>
            ))}
          </ul>
        </section>
      )}

      {d && d.reels.length > 0 && (
        <section className="mt-5">
          <h2 className="text-[16px] font-bold">Reels we studied</h2>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {d.reels.map((r) => (
              <figure key={r.video_id} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="relative aspect-[9/16]">
                  <Cover src={r.thumb} alt={`${label} Reel by @${r.handle}`} />
                  {r.views ? (
                    <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      <Eye className="size-3" aria-hidden /> {fmtCount(r.views)}
                    </span>
                  ) : null}
                </div>
                <figcaption className="p-1.5 text-[10.5px] leading-tight text-muted-foreground">
                  <span className="block truncate font-semibold text-foreground">@{r.handle}</span>
                  {r.hook_type && <span className="block truncate">Opens: {humanise(r.hook_type).toLowerCase()}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-[17px] font-extrabold leading-snug">The full {label} feed is coming</h2>
        <p className="mt-1 text-[13.5px] leading-snug text-muted-foreground">
          Reels from creators your size that broke out, why each one worked, and a shot plan for yours. Join to get it first.
        </p>
        <div className="mt-3">
          <JoinForm compact />
        </div>
      </section>
    </main>
  );
}
