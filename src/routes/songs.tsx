import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Flame, MessageCircle, Music, Pause, Play, Rocket, Users, Youtube } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { Cover } from "@/components/reel/Cover";
import { BestPart } from "@/components/songs/BestPart";
import { earlySongsQuery, trendingSongsQuery, type EarlySong, type TrendingSong } from "@/lib/api";
import { asksLabel, earlyReason, fmtCount, momentLabel, songFitLabels, songMoveLabel, songRole } from "@/lib/format";
import { myConnectionQuery, mySongRequestsQuery, type SongRequest } from "@/lib/igAuth";
import { useProfile } from "@/lib/local";

export const Route = createFileRoute("/songs")({
  head: () => ({ meta: [{ title: "Songs to cover this week · Riyaz" }] }),
  component: SongsPage,
});

type Tab = "trending" | "covering" | "early";

function SongsPage() {
  const profile = useProfile();
  const role = songRole(profile?.instrument);
  const q = useQuery(trendingSongsQuery(role));
  const early = useQuery(earlySongsQuery(role));
  const [tab, setTab] = useState<Tab>("covering");
  const player = usePlayer();
  const [ytOpen, setYtOpen] = useState<string | null>(null);

  const list = q.data && tab !== "early" ? q.data[tab] : [];
  const updated = q.data?.day ? new Date(`${q.data.day}T06:30:00+05:30`).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : null;

  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={`min-h-11 flex-1 rounded-full px-1 text-[12.5px] font-semibold transition-colors ${tab === t ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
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
            {tabBtn("early", "Be early")}
          </div>
        </div>
      </AppHeader>

      <main className="space-y-3 px-3 pb-28 pt-3">
        <p className="px-1 text-[12.5px] leading-snug text-muted-foreground">
          {tab === "covering"
            ? "Songs that singers and guitarists like you are covering in their Reels right now."
            : tab === "trending"
              ? "Songs climbing the Apple Music and YouTube India charts."
              : "Songs rising on the charts that almost no creator like you has covered yet. Cover one early, before everyone does."}{" "}
          {role === "guitarist" ? "Sorted for guitar covers." : "Sorted for singing covers."}
          {updated && ` Updated ${updated}.`}
        </p>

        <FollowerRequests
          playing={player.current}
          onPlay={(r) => {
            if (r.preview_url) player.toggle(`req:${r.song_key}`, r.preview_url);
          }}
        />

        {tab === "early" ? (
          <EarlyList
            q={early}
            role={role}
            playing={player.current}
            onPlay={(e) => {
              if (e.preview_url) player.toggle(e.song_key, e.preview_url);
              else if (e.youtube_id) {
                player.stop();
                setYtOpen(ytOpen === e.song_key ? null : e.song_key);
              }
            }}
            ytOpen={ytOpen}
          />
        ) : null}

        {tab !== "early" && q.isError && !q.data && <ErrorState what="songs" onRetry={() => void q.refetch()} />}
        {tab !== "early" && !q.data && !q.isError && <CardSkeletons count={4} />}

        {tab !== "early" && q.data && list.length === 0 && (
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

        {(tab === "early" ? (early.data?.songs.length ?? 0) > 0 : q.data && list.length > 0) && (
          <p className="px-1 pt-1 text-[11.5px] leading-snug text-muted-foreground">
            Previews are 30-second clips from Apple Music. To use a song in your Reel, pick it in Instagram's audio library.
          </p>
        )}
      </main>
    </>
  );
}

/** "Your followers asked for": only for creators who connected Instagram; hidden when there's nothing to show. */
function FollowerRequests({ playing, onPlay }: { playing: string | null; onPlay: (r: SongRequest) => void }) {
  const conn = useQuery(myConnectionQuery);
  const connected = Boolean(conn.data?.connected);
  const q = useQuery({ ...mySongRequestsQuery, enabled: connected });
  if (!connected || !q.data) return null;
  const list = q.data.requests;
  if (list.length === 0) {
    if (q.data.checked_comments === 0) return null;
    return (
      <section className="rounded-xl border border-border bg-card p-3.5">
        <p className="flex items-center gap-1.5 text-[14px] font-bold">
          <MessageCircle className="size-4 text-pink-strong" aria-hidden /> Your followers' requests
        </p>
        <p className="mt-1 text-[12.5px] leading-snug text-muted-foreground">
          We read {fmtCount(q.data.checked_comments)} comments on your Reels and found no song requests yet. Try ending your next caption with "Comment the song you want next 👇".
        </p>
      </section>
    );
  }
  return (
    <section className="rounded-xl border-2 border-pink-strong/30 bg-card p-3.5" aria-labelledby="req-h">
      <h2 id="req-h" className="flex items-center gap-1.5 text-[15px] font-bold">
        <MessageCircle className="size-4 text-pink-strong" aria-hidden /> Your followers asked for
      </h2>
      <ul className="mt-2 space-y-2">
        {list.slice(0, 5).map((r) => {
          const key = `req:${r.song_key}`;
          return (
            <li key={r.song_key} className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!r.preview_url}
                onClick={() => onPlay(r)}
                aria-label={playing === key ? `Pause ${r.title}` : `Play ${r.title}`}
                className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-ink text-white disabled:opacity-60"
              >
                {r.artwork_url && <img src={r.artwork_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
                <span className="relative grid size-7 place-items-center rounded-full bg-black/55">
                  {!r.preview_url ? <Music className="size-3.5" aria-hidden /> : playing === key ? <Pause className="size-3.5 fill-current" aria-hidden /> : <Play className="size-3.5 fill-current" aria-hidden />}
                </span>
              </button>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold leading-tight">{r.title}</span>
                <span className="block truncate text-[12px] text-muted-foreground">{[r.artist, asksLabel(r.asks)].filter(Boolean).join(" · ")}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 text-[11.5px] leading-snug text-muted-foreground">
        From comments on your own Reels. Covering a requested song? Reply to them: "You asked, I sang it 🎤".
      </p>
    </section>
  );
}

function EarlyList({
  q,
  role,
  playing,
  onPlay,
  ytOpen,
}: {
  q: { data?: { songs: EarlySong[]; history_days: number } | undefined; isError: boolean; refetch: () => unknown };
  role: "singer" | "guitarist";
  playing: string | null;
  onPlay: (s: EarlySong) => void;
  ytOpen: string | null;
}) {
  if (q.isError && !q.data) return <ErrorState what="songs" onRetry={() => void q.refetch()} />;
  if (!q.data) return <CardSkeletons count={4} />;
  const songs = q.data.songs;
  return (
    <>
      {q.data.history_days < 7 && (
        <p className="rounded-lg bg-secondary px-3 py-2 text-[12px] leading-snug text-muted-foreground">
          We've tracked the charts for {q.data.history_days} of the last 7 days, so "climbing" is still rough. It gets sharper every day.
        </p>
      )}
      {songs.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-[14px] text-muted-foreground">
          No early songs today. Every rising song already has covers. Check back tomorrow morning.
        </div>
      ) : (
        <ol className="space-y-2.5">
          {songs.map((s, i) => (
            <EarlyRow key={s.song_key} pos={i + 1} s={s} role={role} playing={playing === s.song_key} onPlay={() => onPlay(s)} ytOpen={ytOpen === s.song_key} />
          ))}
        </ol>
      )}
    </>
  );
}

function EarlyRow({ pos, s, role, playing, onPlay, ytOpen }: { pos: number; s: EarlySong; role: "singer" | "guitarist"; playing: boolean; onPlay: () => void; ytOpen: boolean }) {
  const labels = songFitLabels(s, role);
  const canPlay = Boolean(s.preview_url || s.youtube_id);
  const moment = momentLabel(s.moment);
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
            {!canPlay ? <Music className="size-4" aria-hidden /> : playing ? <Pause className="size-4 fill-current" aria-hidden /> : s.preview_url ? <Play className="size-4 fill-current" aria-hidden /> : <Youtube className="size-4" aria-hidden />}
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight">{s.title}</p>
          <p className="truncate text-[12.5px] text-muted-foreground">{[s.singers, s.film].filter(Boolean).join(" · ")}</p>
        </div>
        <span className="shrink-0 rounded-full bg-rising-soft px-2 py-0.5 text-[11.5px] font-bold text-rising-strong">{s.is_new ? "New" : `↑ ${s.climb}`}</span>
      </div>
      <p className="mt-2 flex gap-1.5 pl-8 text-[12.5px] font-semibold leading-snug text-foreground">
        <Rocket className="mt-0.5 size-3.5 shrink-0 text-rising-strong" aria-hidden /> {earlyReason(s)}
      </p>
      {moment && (
        <p className="mt-1 flex items-center gap-1.5 pl-8 text-[12px] text-muted-foreground">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden /> {moment}
        </p>
      )}
      {labels.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5 pl-8">
          {labels.map((l) => (
            <span key={l} className="rounded-full bg-secondary px-2 py-0.5 text-[11.5px] font-semibold text-foreground">
              {l}
            </span>
          ))}
        </div>
      )}
      {role !== "guitarist" && <BestPart hook={s.hook} title={s.title} className="ml-8 mt-2" />}
      <p className="mt-1.5 pl-8 text-[12px] text-muted-foreground">#{s.best_rank} on the charts today</p>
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
    </li>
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

      {role !== "guitarist" && <BestPart hook={s.hook} title={s.title} className="ml-8 mt-2" />}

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
