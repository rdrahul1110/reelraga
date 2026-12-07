import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { lanesQuery, type LaneGenre } from "@/lib/api";
import { fmtCount, humanise } from "@/lib/format";
import { cleanProfile, profileStore, useProfile } from "@/lib/local";

export const Route = createFileRoute("/lane")({
  head: () => ({
    meta: [
      { title: "Pick your lane — ReelRaga" },
      { name: "description", content: "Choose the genre and style of covers you sing, so we only show Reels in your lane." },
      { property: "og:title", content: "Pick your lane — ReelRaga" },
      { property: "og:description", content: "Choose the genre and style of covers you sing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lane,
});

const stat = (reels: number, breakouts: number) => `${fmtCount(reels)} Reels · ${fmtCount(breakouts)} broke out`;

function Lane() {
  const lanes = useQuery(lanesQuery);
  const profile = useProfile();
  const navigate = useNavigate();
  // null = nothing tapped yet, so the saved lane (or the first ready one) shows as chosen.
  const [picked, setPicked] = useState<{ genre: string; sub_style: string | null } | null>(null);

  const genres = lanes.data?.genres ?? [];
  const ready = genres.filter((g) => g.ready);
  const saved = ready.find((g) => g.genre === profile?.genre);
  const genreKey = picked?.genre ?? saved?.genre ?? ready[0]?.genre;
  const genre: LaneGenre | undefined = genres.find((g) => g.genre === genreKey);
  const savedStyle = saved && saved.genre === genreKey ? (profile?.sub_style ?? null) : null;
  const styleKey = picked ? picked.sub_style : genre?.styles.some((s) => s.sub_style === savedStyle && s.ready) ? savedStyle : null;

  const go = () => {
    if (!genre) return;
    profileStore.set(cleanProfile({ ...(profile ?? {}), genre: genre.genre, sub_style: styleKey ?? undefined }));
    void navigate({ to: "/about" });
  };

  const card = (on: boolean, disabled: boolean) =>
    `flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-all active:scale-[0.99] ${
      disabled ? "border-dashed border-border opacity-60" : on ? "border-primary ring-1 ring-primary" : "border-border"
    }`;

  return (
    <>
      <AppHeader step={0} back />
      <main className="space-y-5 px-4 pb-40 pt-5">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight">Pick your lane</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">What kind of covers do you sing?</p>
        </div>

        {lanes.isPending && <CardSkeletons count={4} />}
        {lanes.isError && <ErrorState what="the lanes" onRetry={() => void lanes.refetch()} />}

        {lanes.data && (
          <>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Genre">
              {genres.map((g) =>
                g.ready ? (
                  <button
                    key={g.genre}
                    type="button"
                    aria-pressed={g.genre === genreKey}
                    onClick={() => setPicked({ genre: g.genre, sub_style: null })}
                    className={`${chipBase} min-h-11 ${g.genre === genreKey ? chipOn : chipOff}`}
                  >
                    {humanise(g.genre)}
                  </button>
                ) : (
                  <span key={g.genre} className={`${chipBase} min-h-11 border-dashed border-border text-muted-foreground`}>
                    {humanise(g.genre)} · soon
                  </span>
                ),
              )}
            </div>

            {genre ? (
              <div className="space-y-2" role="group" aria-label={`${humanise(genre.genre)} styles`}>
                <button type="button" aria-pressed={styleKey === null} onClick={() => setPicked({ genre: genre.genre, sub_style: null })} className={card(styleKey === null, false)}>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold">All {humanise(genre.genre)} covers</span>
                    <span className="block text-[12px] tabular-nums text-muted-foreground">{stat(genre.reels, genre.breakouts)}</span>
                  </span>
                  {styleKey === null && <Check className="size-5 shrink-0 text-primary-strong" aria-hidden />}
                </button>
                {genre.styles.map((s) => {
                  const on = styleKey === s.sub_style;
                  return (
                    <button
                      key={s.sub_style}
                      type="button"
                      disabled={!s.ready}
                      aria-pressed={on}
                      onClick={() => setPicked({ genre: genre.genre, sub_style: s.sub_style })}
                      className={card(on, !s.ready)}
                    >
                      <span className="min-w-0">
                        <span className="block text-[15px] font-bold">{humanise(s.sub_style)}</span>
                        <span className="block text-[12px] tabular-nums text-muted-foreground">{s.ready ? stat(s.reels, s.breakouts) : "Coming soon"}</span>
                      </span>
                      {on && <Check className="size-5 shrink-0 text-primary-strong" aria-hidden />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="rounded-xl border border-border bg-card p-5 text-center text-[14px] text-muted-foreground">
                We're still collecting Reels. Lanes will open here soon.
              </p>
            )}
          </>
        )}
      </main>
      <BottomDock>
        <button type="button" onClick={go} disabled={!genre} className={igButton}>
          Continue
        </button>
      </BottomDock>
    </>
  );
}
