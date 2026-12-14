import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flame, Music, Pause, Play, Users, Youtube } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { trendingSongsQuery, type TrendingSong } from "@/lib/api";
import { fmtCount, songFitLabels, songMoveLabel, songRole } from "@/lib/format";
import { useProfile } from "@/lib/local";

export const Route = createFileRoute("/songs")({
  head: () => ({ meta: [{ title: "Songs to cover this week · Riyaz" }] }),
  component: SongsPage,
});

type Tab = "trending" | "covering";

function SongsPage() {
  const profile = useProfile();
  const role = songRole(profile?.instrument);
  const q = useQuery(trendingSongsQuery(role));
  const [tab, setTab] = useState<Tab>("covering");
  const player = usePlayer();
  const [ytOpen, setYtOpen] = useState<string | null>(null);

  const list = q.data ? q.data[tab] : [];
  const updated = q.data?.day ? new Date(`${q.data.day}T06:30:00+05:30`).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : null;

  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={`min-h-11 flex-1 rounded-full text-[13px] font-semibold transition-colors ${tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <AppHeader back title="Songs to cover">
        <div className="border-t border-border px-4 py-2">
          <div className="flex rounded-full bg-secondary p-1" role="tablist" aria-label="Song list">
            {tabBtn("covering", "Creators like you")}
            {tabBtn("trending", "Trending now")}
          </div>
        </div>
      </AppHeader>

      <main className="space-y-3 px-3 pb-28 pt-3">
        <p className="px-1 text-[12.5px] leading-snug text-muted-foreground">
          {tab === "covering"
            ? "Songs that singers and guitarists like you are covering in their Reels right now."
            : "Songs climbing the Apple Music and YouTube India charts."}{" "}
          {role === "guitarist" ? "Sorted for guitar covers." : "Sorted for singing covers."}
          {updated && ` Updated ${updated}.`}
        </p>

        {q.isError && !q.data && <ErrorState what="songs" onRetry={() => void q.refetch()} />}
        {!q.data && !q.isError && <CardSkeletons count={4} />}

        {q.data && list.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
            No songs here yet. Check back tomorrow morning.
          </div>
        )}

        <ol className="space-y-2.5">
          {list.map((s, i) => (
            <SongRow
              key={s.song_key}
              pos={i + 1}
              s={s}
              role={role}
              tab={tab}
              playing={player.current === s.song_key}
              onPlay={() => {
                if (s.preview_url) player.toggle(s.song_key, s.preview_url);
                else if (s.youtube_id) {
                  player.stop();
                  setYtOpen(ytOpen === s.song_key ? null : s.song_key);
                }
              }}
              ytOpen={ytOpen === s.song_key}
            />
          ))}
        </ol>

        {q.data && list.length > 0 && (
          <p className="px-1 pt-1 text-[11.5px] leading-snug text-muted-foreground">
            Previews are 30-second clips from Apple Music. To use a song in your Reel, pick it in Instagram's audio library.
          </p>
        )}
      </main>
    </>
  );
}

function SongRow({
  pos,
  s,
  role,
  tab,
  playing,
  onPlay,
  ytOpen,
}: {
  pos: number;
  s: TrendingSong;
  role: "singer" | "guitarist";
  tab: Tab;
  playing: boolean;
  onPlay: () => void;
  ytOpen: boolean;
}) {
  const labels = songFitLabels(s, role);
  const move = tab === "trending" ? songMoveLabel(s.move, s.move_by) : null;
  const canPlay = Boolean(s.preview_url || s.youtube_id);
  const charts = [s.on_apple && "Apple Music", s.on_youtube && "YouTube"].filter(Boolean).join(" + ");

  return (
    <li className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-3">
        <span className="w-5 shrink-0 text-center text-[13px] font-bold tabular-nums text-muted-foreground">{pos}</span>
        <button
          type="button"
          onClick={onPlay}
          disabled={!canPlay}
          aria-label={playing ? `Pause ${s.title}` : `Play ${s.title}`}
          className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-ink text-ink-foreground disabled:opacity-60"
        >
          {s.artwork_url ? <img src={s.artwork_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" /> : null}
          <span className={`relative grid size-8 place-items-center rounded-full ${s.artwork_url ? "bg-black/55" : ""}`}>
            {!canPlay ? (
              <Music className="size-4" aria-hidden />
            ) : playing ? (
              <Pause className="size-4 fill-current" aria-hidden />
            ) : s.preview_url ? (
              <Play className="size-4 fill-current" aria-hidden />
            ) : (
              <Youtube className="size-4" aria-hidden />
            )}
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight">{s.title}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{[s.singers, s.film].filter(Boolean).join(" · ")}</p>
        </div>
        {move && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-bold ${move.startsWith("↑") || move === "New" ? "bg-rising-soft text-rising-strong" : "bg-secondary text-muted-foreground"}`}>
            {move}
          </span>
        )}
      </div>

      {labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 pl-8">
          {labels.map((l) => (
            <span key={l} className="rounded-full bg-secondary px-2 py-0.5 text-[11.5px] font-semibold text-foreground">
              {l}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 space-y-1 pl-8 text-[12px] leading-snug text-muted-foreground">
        {s.best_rank && (
          <p>
            #{s.best_rank} on {charts}
            {s.days_on_chart_7d > 1 && ` · ${s.days_on_chart_7d} of the last 7 days`}
          </p>
        )}
        {s.peer_reels > 0 && (
          <p className="flex items-center gap-1">
            <Users className="size-3.5 shrink-0" aria-hidden />
            Used in {fmtCount(s.peer_reels)} {s.peer_reels === 1 ? "Reel" : "Reels"} by creators like you
            {s.peer_breakouts > 0 && (
              <span className="inline-flex items-center gap-0.5 font-semibold text-rising-strong">
                {" "}
                · <Flame className="size-3.5" aria-hidden /> {fmtCount(s.peer_breakouts)} broke out
              </span>
            )}
          </p>
        )}
      </div>

      {ytOpen && s.youtube_id && (
        <div className="mt-2.5 overflow-hidden rounded-lg bg-black">
          <div className="relative aspect-video">
            <iframe
              className="absolute inset-0 size-full"
              src={`https://www.youtube-nocookie.com/embed/${s.youtube_id}?autoplay=1&rel=0&playsinline=1`}
              title={`Play ${s.title}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {s.reels.length > 0 && (
        <div className="mt-2.5 flex gap-2 pl-8">
          {s.reels.map((r) => (
            <Link
              key={r.video_id}
              to="/reel/$id"
              params={{ id: r.video_id }}
              className="relative block aspect-[9/16] w-16 overflow-hidden rounded-md border border-border"
              aria-label={`Reel by @${r.handle}`}
            >
              <Cover src={r.thumb} alt={`Reel by @${r.handle}`} />
              {r.breakout && <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-center text-[9.5px] font-bold text-white">Breakout</span>}
            </Link>
          ))}
          <p className="self-end text-[11.5px] leading-snug text-muted-foreground">Tap a Reel to see why it worked</p>
        </div>
      )}
    </li>
  );
}

/** One shared audio element: only one preview plays at a time, and it stops when you leave the page. */
function usePlayer() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const a = new Audio();
    a.preload = "none";
    a.onended = () => setCurrent(null);
    a.onerror = () => setCurrent(null);
    audio.current = a;
    return () => {
      a.pause();
      a.src = "";
    };
  }, []);

  const stop = () => {
    audio.current?.pause();
    setCurrent(null);
  };
  const toggle = (key: string, url: string) => {
    const a = audio.current;
    if (!a) return;
    if (current === key) return stop();
    a.src = url;
    void a.play().catch(() => setCurrent(null));
    setCurrent(key);
  };
  return { current, toggle, stop };
}
