import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, CalendarDays, ChevronRight, Lightbulb, Music, Pause, PenLine, Play, Sparkles, TrendingUp, Users } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { Cover } from "@/components/reel/Cover";
import { IdeaCard } from "@/components/explore/IdeaCard";
import { OpeningLines } from "@/components/explore/OpeningLines";
import { HookCard, RephraseSheet } from "@/components/hooks/Hooks";
import { WallSheet } from "@/components/start/WallSheet";
import { Skeleton } from "@/components/ui/skeleton";
import { earlySongsQuery, hookTemplatesQuery, startWallQuery, trendingSongsQuery, type EarlySong, type HookKind, type HookTemplate, type StartWallReel, type TrendingSong } from "@/lib/api";
import { bestPartLine, fmtCount, fmtVsFollowers, styleNicheWord } from "@/lib/format";
import { appNiche, isStyleNiche, startAnswersStore } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";
import { savedIdeasStore } from "@/lib/saves";

export const Route = createFileRoute("/ideas")({
  head: () => ({ meta: [{ title: "Ideas — Riyaz" }, { name: "description", content: "Songs to cover, songs rising early, creators your size who broke out, and moments coming up." }] }),
  component: Ideas,
});

const MAX_BY_SIZE: Record<string, number | null> = { new: 1000, under1k: 1000, "1k10k": 10000, "10kplus": null };

function Ideas() {
  const answers = useLocal(startAnswersStore);
  const profile = useProfile();
  const niche = appNiche(answers, profile);
  const music = !isStyleNiche(niche);
  const role = niche === "guitar" ? "guitarist" : "singer";
  const songs = useQuery({ ...trendingSongsQuery(role, 10), enabled: music });
  const early = useQuery({ ...earlySongsQuery(role, 10), enabled: music });
  const size = answers.size ? (MAX_BY_SIZE[answers.size] ?? null) : null;
  const peers = useQuery(startWallQuery(niche, size ?? 10000));
  const [open, setOpen] = useState<StartWallReel | null>(null);
  const player = usePreview();
  const ideas = useLocal(savedIdeasStore);
  const [allIdeas, setAllIdeas] = useState(false);
  const hookNiche = niche ?? "singing";
  const [hookKind, setHookKind] = useState<HookKind>("screen");
  const [allHooks, setAllHooks] = useState(false);
  const hooks = useQuery(hookTemplatesQuery(hookNiche, hookKind));
  const [making, setMaking] = useState<HookTemplate | null>(null);

  const covering = (songs.data?.covering.length ? songs.data.covering : (songs.data?.trending ?? [])).slice(0, 8);
  const rising = (early.data?.songs ?? []).filter((s) => !s.moment).slice(0, 3);
  const moments = (early.data?.songs ?? []).filter((s) => s.moment).slice(0, 4);
  const peerReels = (peers.data?.reels ?? []).slice(0, 8);
  const H2 = "flex items-center gap-1.5 text-[16px] font-extrabold tracking-tight";

  return (
    <>
      <TopBar title="Ideas" />
      <main className="space-y-6 px-3 pb-28 pt-2">
        {ideas.length > 0 && (
          <section aria-label="Saved ideas">
            <h2 className={H2}>
              <Bookmark className="size-4.5 text-pink-strong" aria-hidden /> Saved ideas
            </h2>
            <ul className="mt-2 space-y-3">
              {(allIdeas ? ideas : ideas.slice(0, 2)).map((x) => <IdeaCard key={x.id} idea={x} from="ideas" />)}
            </ul>
            {ideas.length > 2 && <button type="button" onClick={() => setAllIdeas((v) => !v)} className="mt-1 min-h-11 text-[14px] font-semibold text-primary-strong">{allIdeas ? "Show fewer" : `Show all ${ideas.length}`}</button>}
          </section>
        )}
        {!music && niche && <OpeningLines niche={niche} />}
        {music && (
          <section aria-label="Songs to cover this week">
            <div className="flex items-center justify-between">
              <h2 className={H2}>
                <Music className="size-4.5 text-pink-strong" aria-hidden /> Songs to cover this week
              </h2>
              <Link to="/songs" className="inline-flex min-h-9 items-center text-[13px] font-semibold text-primary-strong">
                See all <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            {songs.isPending ? (
              <div className="mt-2 flex gap-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-44 w-36 shrink-0 rounded-xl" />
                ))}
              </div>
            ) : covering.length === 0 ? (
              <p className="mt-2 text-[13px] text-muted-foreground">No song data yet this week.</p>
            ) : (
              <div className="no-scrollbar -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
                {covering.map((s) => (
                  <SongCard key={s.song_key} s={s} role={role} playing={player.playing === s.song_key} onPlay={() => player.toggle(s.song_key, s.preview_url)} />
                ))}
              </div>
            )}
          </section>
        )}

        <Link to="/script/new" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 active:scale-[0.99]">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10">
            <Lightbulb className="size-5 text-primary-strong" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold">Start from your own thought</span>
            <span className="block text-[12.5px] text-muted-foreground">{music ? "Tell us the song, and we'll plan the Reel with you" : "Tell us one thing, and we'll write the script with you"}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>

        <Link to="/scripts" className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 active:scale-[0.99]">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10">
            <PenLine className="size-5 text-primary-strong" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-extrabold">Scripts that broke out</span>
            <span className="block text-[12.5px] text-muted-foreground">Preview · see why the words worked, then write yours</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        </Link>

        {(hooks.isPending || (hooks.data ?? []).length > 0 || hookKind !== "screen") && (
        <section aria-label="Hooks and captions that worked">
          <h2 className={H2}>
            <PenLine className="size-4.5 text-primary-strong" aria-hidden /> Hooks & captions that worked
          </h2>
          <div className="mt-2 flex rounded-full bg-secondary p-1" role="tablist" aria-label="Hook type">
            {(["screen", "caption"] as HookKind[]).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={hookKind === k}
                onClick={() => {
                  setHookKind(k);
                  setAllHooks(false);
                }}
                className={`min-h-9 flex-1 rounded-full text-[13px] font-semibold ${hookKind === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
              >
                {k === "screen" ? "Text on screen" : "Captions"}
              </button>
            ))}
          </div>
          {hooks.isPending ? (
            <Skeleton className="mt-2 h-32 w-full rounded-xl" />
          ) : (hooks.data ?? []).length === 0 ? (
            <p className="mt-2 rounded-xl border border-border bg-card p-4 text-center text-[13px] text-muted-foreground">Not enough Reels yet to spot patterns here. Check back soon.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {(hooks.data ?? []).slice(0, allHooks ? 10 : 3).map((t) => (
                <HookCard key={`${hookKind}-${t.rank}`} t={t} onMake={() => setMaking(t)} />
              ))}
              {!allHooks && (hooks.data ?? []).length > 3 && (
                <button type="button" onClick={() => setAllHooks(true)} className="flex min-h-11 w-full items-center justify-center rounded-xl border border-border bg-card text-[13.5px] font-semibold">
                  Show all {(hooks.data ?? []).length}
                </button>
              )}
            </div>
          )}
        </section>
        )}

        {music && rising.length > 0 && (
          <section aria-label="Be early">
            <div className="flex items-center justify-between">
              <h2 className={H2}>
                <TrendingUp className="size-4.5 text-opportunity-strong" aria-hidden /> Be early: rising now
              </h2>
              <Link to="/songs" className="inline-flex min-h-9 items-center text-[13px] font-semibold text-primary-strong">
                More <ChevronRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-card">
              {rising.map((s) => (
                <EarlyItem key={s.song_key} s={s} playing={player.playing === s.song_key} onPlay={() => player.toggle(s.song_key, s.preview_url)} />
              ))}
            </ul>
          </section>
        )}

        <section aria-label="Creators your size who broke out">
          <h2 className={H2}>
            <Users className="size-4.5 text-primary-strong" aria-hidden /> People your size who broke out
          </h2>
          <p className="text-[12.5px] text-muted-foreground">
            {peers.data && !peers.data.sized ? "Not enough creators your exact size yet, so these are a little bigger." : "Small accounts, big Reels. Tap one to see why."}
          </p>
          {peers.isPending ? (
            <div className="mt-2 flex gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="aspect-[9/16] w-28 shrink-0 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="no-scrollbar -mx-3 mt-2 flex gap-2 overflow-x-auto px-3 pb-1">
              {peerReels.map((r) => (
                <button key={r.video_id} type="button" onClick={() => setOpen(r)} className="relative aspect-[9/16] w-28 shrink-0 overflow-hidden rounded-xl bg-secondary text-left active:scale-[0.98]" aria-label={`Reel by @${r.handle}`}>
                  <Cover src={r.thumb} alt="" />
                  <span className="absolute left-1.5 top-1.5 rounded-md bg-opportunity-strong px-1.5 py-0.5 text-[12px] font-extrabold tabular-nums text-primary-foreground">{fmtVsFollowers(r.reach_x)}</span>
                  <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-1.5 pb-1.5 pt-8 text-primary-foreground">
                    <span className="block truncate text-[11px] font-bold">@{r.handle}</span>
                    {r.followers != null && <span className="block text-[10.5px] tabular-nums opacity-90">{fmtCount(r.followers)} followers</span>}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {music && moments.length > 0 && (
          <section aria-label="Coming up">
            <h2 className={H2}>
              <CalendarDays className="size-4.5 text-pink-strong" aria-hidden /> Coming up
            </h2>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border bg-card">
              {moments.map((s) => (
                <li key={s.song_key} className="flex min-h-14 items-center gap-3 px-3.5 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold">{s.moment!.name}</span>
                    <span className="block truncate text-[12.5px] text-muted-foreground">
                      {s.moment!.days_until <= 0 ? "Today" : `In ${s.moment!.days_until} days`} · fits “{s.title}”
                    </span>
                  </span>
                  <PlayBtn on={player.playing === s.song_key} disabled={!s.preview_url} onClick={() => player.toggle(s.song_key, s.preview_url)} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {!music && (
          <Link to="/style" className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 active:scale-[0.99]">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold">What {styleNicheWord(niche)} Reels do in the first 3 seconds</span>
              <span className="block text-[12.5px] text-muted-foreground">Patterns from Reels that beat their usual</span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
          </Link>
        )}
      </main>
      <WallSheet reel={open} onClose={() => setOpen(null)} />
      <RephraseSheet key={making ? `${hookKind}-${making.rank}` : "none"} niche={hookNiche} kind={hookKind} t={making} onClose={() => setMaking(null)} />
    </>
  );
}

function SongCard({ s, role, playing, onPlay }: { s: TrendingSong; role: "singer" | "guitarist"; playing: boolean; onPlay: () => void }) {
  const best = role === "singer" ? bestPartLine(s.hook) : null;
  return (
    <div className="w-36 shrink-0 rounded-xl border border-border bg-card p-2">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-secondary">
        {s.artwork_url ? <img src={s.artwork_url} alt="" className="size-full object-cover" loading="lazy" /> : <Music className="m-auto mt-10 size-8 text-muted-foreground" aria-hidden />}
        <span className="absolute bottom-1.5 right-1.5">
          <PlayBtn on={playing} disabled={!s.preview_url} onClick={onPlay} />
        </span>
      </div>
      <p className="mt-1.5 truncate text-[13.5px] font-bold">{s.title}</p>
      <p className="truncate text-[11.5px] text-muted-foreground">{s.singers ?? s.film ?? ""}</p>
      <p className="mt-0.5 truncate text-[11.5px] font-semibold text-primary-strong">
        {best ? best.line : s.peer_creators > 0 ? `${fmtCount(s.peer_creators)} creators covering` : s.move === "up" ? "Rising on the charts" : "On the charts"}
      </p>
    </div>
  );
}

function EarlyItem({ s, playing, onPlay }: { s: EarlySong; playing: boolean; onPlay: () => void }) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-3.5 py-2.5">
      {s.artwork_url ? <img src={s.artwork_url} alt="" className="size-10 shrink-0 rounded-md object-cover" loading="lazy" /> : <span className="size-10 shrink-0 rounded-md bg-secondary" />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-bold">{s.title}</span>
        <span className="block truncate text-[12px] text-muted-foreground">
          {s.is_new ? "New on the charts" : s.climb ? `Up ${s.climb} places` : `#${s.best_rank} on the charts`}
          {s.peer_reels > 0 ? ` · ${fmtCount(s.peer_reels)} covers so far` : " · no covers yet"}
        </span>
      </span>
      <PlayBtn on={playing} disabled={!s.preview_url} onClick={onPlay} />
    </li>
  );
}

function PlayBtn({ on, disabled, onClick }: { on: boolean; disabled: boolean; onClick: () => void }) {
  if (disabled) return null;
  return (
    <button type="button" onClick={onClick} aria-label={on ? "Pause preview" : "Play preview"} className="grid size-9 shrink-0 place-items-center rounded-full bg-black/70 text-white active:scale-95">
      {on ? <Pause className="size-4 fill-white" aria-hidden /> : <Play className="ml-0.5 size-4 fill-white" aria-hidden />}
    </button>
  );
}

/** One shared 30-second preview player for the page. */
function usePreview() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  const toggle = (key: string, url: string | null) => {
    if (!url) return;
    if (playing === key) {
      audio.current?.pause();
      setPlaying(null);
      return;
    }
    audio.current?.pause();
    const a = new Audio(url);
    a.onended = () => setPlaying(null);
    void a.play().catch(() => setPlaying(null));
    audio.current = a;
    setPlaying(key);
  };
  return { playing, toggle };
}
