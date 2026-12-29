import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Cover } from "@/components/reel/Cover";
import { Skeleton } from "@/components/ui/skeleton";
import { heroQuery, reelQuery, type ReelDetail } from "@/lib/api";
import { fmtCount, fmtReach, humanise } from "@/lib/format";
import { Container, Eyebrow, Heading } from "./shared";

interface Spot {
  key: string;
  label: string;
  title: string;
  body: string;
  note?: string | null | undefined;
  /** position on the cover, in % */
  x: number;
  y: number;
}

function spotsFor(d: ReelDetail): Spot[] {
  const beats = d.beats?.beats ?? [];
  const hook = beats.find((b) => b.beat === "hook");
  const peak = beats.find((b) => b.beat === "peak");
  const made = d.how_it_was_made;
  const out: Spot[] = [];
  if (hook?.what) out.push({ key: "hook", label: "0:00", title: "The first 3 seconds", body: hook.what, note: hook.vs_niche, x: 22, y: 18 });
  if (made?.first_3s_text)
    out.push({ key: "text", label: "Aa", title: "Text on screen", body: `"${made.first_3s_text}"`, note: humanise(made.text_style), x: 70, y: 40 });
  if (peak?.what) out.push({ key: "peak", label: "★", title: "The standout moment", body: peak.what, note: peak.vs_niche, x: 34, y: 62 });
  if (made?.lighting || made?.setting)
    out.push({
      key: "set",
      label: "☀",
      title: "Light and place",
      body: [humanise(made.lighting), humanise(made.setting)].filter((v) => v !== "—").join(" · "),
      note: made.backing === "none" ? "Voice only, no backing music" : made.backing ? `Sound: ${humanise(made.backing)}` : null,
      x: 72,
      y: 80,
    });
  return out;
}

/** A real breakout with tappable hotspots, then the reasons it broke out. */
export function InsideBreakout() {
  const hero = useQuery(heroQuery);
  const id = hero.data?.video_id;
  const detail = useQuery({ ...reelQuery(id ?? "", null), enabled: Boolean(id) });
  const d = detail.data?.found ? detail.data : null;
  const spots = d ? spotsFor(d) : [];
  const [picked, setPicked] = useState(0);
  const spot = spots[Math.min(picked, Math.max(0, spots.length - 1))];
  const reasons = (d?.reasons ?? []).slice(0, 3);

  return (
    <section id="inside" className="scroll-mt-16 bg-backdrop py-20">
      <Container>
        <Eyebrow>Inside a breakout</Eyebrow>
        <Heading before="Tap the Reel to see" accent="why" after=" it worked." />
        {d ? (
          <p className="mt-3 max-w-2xl text-[16px] text-muted-foreground tabular-nums">
            @{d.handle} had {fmtCount(d.followers)} followers. This cover got {fmtCount(d.views)} views, {fmtReach(d.reach_x)} their
            followers.
          </p>
        ) : null}

        <div className="mt-10 grid gap-10 lg:grid-cols-[360px_1fr] lg:items-start">
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[360px] overflow-hidden rounded-3xl bg-secondary shadow-2xl">
            {d ? <Cover src={d.thumbnail_url} alt={`Cover of the Reel by @${d.handle}`} /> : <Skeleton className="size-full rounded-none" />}
            {spots.map((s, i) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setPicked(i)}
                aria-pressed={picked === i}
                aria-label={s.title}
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                className={`absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-primary-foreground text-[13px] font-extrabold text-primary-foreground shadow-lg transition-transform ${picked === i ? "scale-110 bg-ig-gradient" : "animate-float bg-black/55 backdrop-blur-sm"}`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="space-y-5">
            {spot && (
              <div key={spot.key} className="animate-rise rounded-2xl bg-ink p-6 text-ink-foreground">
                <p className="text-[12px] font-bold uppercase tracking-wide text-ink-muted">{spot.title}</p>
                <p className="mt-2 text-[22px] font-bold leading-snug">{spot.body}</p>
                {spot.note && <p className="mt-2 text-[14px] text-ink-muted">{spot.note}</p>}
                <div className="mt-4 flex gap-1.5" aria-hidden>
                  {spots.map((s, i) => (
                    <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i === picked ? "bg-ig-gradient" : "bg-ink-line"}`} />
                  ))}
                </div>
              </div>
            )}
            {reasons.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-3">
                {reasons.map((r, i) => (
                  <article
                    key={r.sentence}
                    className={`rounded-2xl p-4 ${["bg-opportunity-soft", "bg-rising-soft", "bg-pink-soft"][i]}`}
                  >
                    <p className="text-[15px] font-bold leading-snug">{r.sentence}</p>
                    {r.lift != null && (
                      <p className="mt-2 text-[13px] font-semibold tabular-nums text-foreground/80">Broke out {fmtReach(r.lift)} as often</p>
                    )}
                    {r.reels_with_trait != null && (
                      <p className="mt-0.5 text-[12px] tabular-nums text-muted-foreground">Seen in {r.reels_with_trait} Reels</p>
                    )}
                  </article>
                ))}
              </div>
            )}
            {id && (
              <Link to="/reel/$id" params={{ id }} className="inline-flex items-center gap-1 text-[15px] font-bold text-primary-strong hover:underline">
                Open the full breakdown →
              </Link>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
