import { OfferCard } from "@/components/reel/OfferCard";
import { DeepWatch } from "@/components/style/DeepWatch";
import { PartsCard } from "@/components/style/PartsCard";
import { logEvent } from "@/lib/landing";
import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, Clapperboard, Clock, Copy, ExternalLink, Eye, Guitar, Hash, MapPin, Mic, Music, Pause, PenLine, Play, Sun, Type, type LucideIcon } from "lucide-react";
import { ownNumbers } from "@/lib/checkin";
import { AppHeader } from "@/components/app/AppHeader";
import { StepLine } from "@/components/explore/StepLine";
import { BottomDock } from "@/components/app/BottomDock";
import { Fold } from "@/components/app/Fold";
import { CardSkeletons, ErrorState } from "@/components/app/States";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Cover } from "@/components/reel/Cover";
import { ReelPlayer } from "@/components/reel/ReelPlayer";
import { BestPart } from "@/components/songs/BestPart";
import { ReelHooks } from "@/components/hooks/ReelHooks";
import { ReactionRow } from "@/components/reel/ReactionRow";
import { MissedTraits, ReelVerdict, type KindInfo } from "@/components/reel/ReelVerdict";
import { Skeleton } from "@/components/ui/skeleton";
import { useCountUp } from "@/hooks/use-count-up";
import { reelQuery, type Beat, type Reason, type ReelDetail } from "@/lib/api";
import { useReact } from "@/lib/feedback";
import { breakoutLabel, fmtCount, fmtDuration, fmtReach, humanise, isBreakout, reasonGroup } from "@/lib/format";
import { useProfile } from "@/lib/local";
import { toast } from "sonner";

export const Route = createFileRoute("/reel/$id")({
  head: () => ({
    meta: [
      { title: "Why this Reel worked — Riyaz" },
      { name: "description", content: "What made this singing Reel break out, and what to copy in your next one." },
      { property: "og:title", content: "Why this Reel worked — Riyaz" },
      { property: "og:description", content: "What made this singing Reel break out, and what to copy in your next one." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReelPage,
});

const H2 = "text-[13px] font-bold uppercase tracking-wide text-muted-foreground";
const BEAT_STYLE: Record<Beat["beat"], { dot: string; name: string }> = {
  hook: { dot: "bg-primary", name: "Hook" },
  peak: { dot: "bg-ig-pink", name: "Peak" },
  ending: { dot: "bg-ig-purple", name: "Ending" },
};

function ReelPage() {
  const { id } = Route.useParams();
  const profile = useProfile();
  const q = useQuery(reelQuery(id, profile));
  const d = q.data;

  return (
    <>
      <AppHeader step={2} back title="Why it worked" />
      <main className="space-y-4 px-4 pb-64 pt-4">
        <StepLine at={0} way="shots" />
        {q.isPending && (
          <>
            <Skeleton className="mx-auto aspect-[9/16] h-[52vh] max-h-[460px] rounded-2xl" />
            <CardSkeletons />
          </>
        )}
        {q.isError && <ErrorState what="this Reel" onRetry={() => void q.refetch()} />}
        {d && !d.found && (
          <div className="rounded-xl border border-border bg-card p-6 text-center">
            <p className="text-[15px] font-semibold">We don't have this Reel any more</p>
            <Link to="/feed" className={`${secondaryButton} mt-4 h-11`}>
              Back to my Reels
            </Link>
          </div>
        )}
        {d?.found && <Detail id={id} d={d} />}
      </main>
    </>
  );
}

function ReachMeter({ d }: { d: ReelDetail }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const reach = useCountUp(d.reach_x ?? 0);
  const followers = d.followers ?? 0;
  const views = d.views ?? 0;
  const max = Math.max(followers, views, 1);
  const pct = (v: number) => (grown ? `${Math.max(2, (v / max) * 100)}%` : "0%");
  const bar = "h-3 rounded-full transition-[width] duration-1000 ease-out";
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label="Reach">
      <div className="flex items-end justify-between gap-3">
        <p className={H2}>Reach</p>
        {d.reach_x != null && (
          <p className={`text-[40px] font-extrabold leading-none tabular-nums ${isBreakout(d.reach_x) ? "text-opportunity-strong" : "text-foreground"}`} data-testid="reach-number">
            <span aria-hidden>{fmtReach(reach)}</span>
            <span className="sr-only">{fmtReach(d.reach_x)} their followers</span>
            <span className="mt-1 block text-right text-[13px] font-semibold text-muted-foreground" aria-hidden>their followers</span>
          </p>
        )}
      </div>
      <div className="mt-3 space-y-2.5 text-[13px] font-semibold tabular-nums">
        <div>
          <p className="mb-1 text-muted-foreground">Followers {fmtCount(d.followers)}</p>
          <div className={`${bar} bg-border`} style={{ width: pct(followers) }} />
        </div>
        <div>
          <p className="mb-1">Views {fmtCount(d.views)}</p>
          <div className={`${bar} bg-ig-gradient`} style={{ width: pct(views) }} />
        </div>
      </div>
    </section>
  );
}

function Timeline({ beats, duration }: { beats: Beat[]; duration: number | null }) {
  const dur = duration && duration > 0 ? duration : null;
  const at = (b: Beat): number => {
    if (b.beat === "hook") return 0;
    if (b.beat === "ending") return 100;
    if (b.position_pct != null) return b.position_pct;
    if (b.sec != null && dur) return (b.sec / dur) * 100;
    return 50;
  };
  const hook = beats.find((b) => b.beat === "hook");
  const hookWidth = hook?.to_sec != null && dur ? Math.max(4, ((hook.to_sec - (hook.from_sec ?? 0)) / dur) * 100) : 5;
  return (
    <div className="px-2 pb-1 pt-3" aria-hidden>
      <div className="relative h-2 rounded-full bg-secondary">
        {hook && <span className="absolute inset-y-0 left-0 rounded-full bg-primary/40" style={{ width: `${hookWidth}%` }} />}
        {beats.map((b) => (
          <span
            key={b.beat}
            className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card ${BEAT_STYLE[b.beat].dot}`}
            style={{ left: `${Math.min(100, Math.max(0, at(b)))}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] font-semibold tabular-nums text-muted-foreground">
        <span>0s</span>
        {dur && <span>{fmtDuration(dur)}</span>}
      </div>
    </div>
  );
}

type Fact = { Icon: LucideIcon; label: string; value: string };

function WhySection({ title, Icon, facts, reasons, quote }: { title: string; Icon: LucideIcon; facts: Fact[]; reasons: Reason[]; quote?: { label: string; text: string } | null }) {
  const shown = facts.filter((f) => f.value && f.value !== "—");
  const [more, setMore] = useState(reasons.length === 0);
  if (shown.length === 0 && reasons.length === 0 && !quote) return null;
  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 text-[15px] font-bold">
        <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary-strong">
          <Icon className="size-4" aria-hidden />
        </span>
        {title}
      </h3>
      {reasons.length > 0 && (
        <ul className="mt-3 space-y-2">
          {reasons.map((r) => (
            <li key={r.sentence} className="flex gap-2 text-[14px] font-semibold leading-snug">
              <Check className="mt-0.5 size-4 shrink-0 text-opportunity-strong" strokeWidth={3} aria-hidden />
              <span>
                {r.sentence}
                {r.confidence && r.confidence !== "strong" && <span className="ml-1.5 rounded-full bg-secondary px-1.5 py-0.5 align-middle text-[10.5px] font-bold text-muted-foreground">Early sign</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(quote || shown.length > 0) && (
        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="mt-2.5 inline-flex min-h-9 items-center gap-1 text-[12.5px] font-semibold text-muted-foreground">
          {more ? "Hide details" : "See details"} <ChevronDown className={`size-3.5 transition-transform ${more ? "rotate-180" : ""}`} aria-hidden />
        </button>
      )}
      {more && quote && (
        <figure className="mt-2 rounded-lg bg-background p-3">
          <figcaption className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{quote.label}</figcaption>
          <blockquote className="mt-0.5 text-[14px] font-bold leading-snug">“{quote.text}”</blockquote>
        </figure>
      )}
      {more && shown.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-border pt-3">
          {shown.map(({ Icon: I, label, value }) => (
            <div key={label} className="flex min-w-0 items-start gap-2">
              <I className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</dt>
                <dd className="text-[13px] font-bold leading-snug">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

function Detail({ id, d }: { id: string; d: ReelDetail }) {
  const [ytOpen, setYtOpen] = useState(false);
  const [allTags, setAllTags] = useState(false);
  const react = useReact();
  const profile = useProfile();
  // The server multiplies by the size they picked when we don't know their real followers. That number isn't theirs, so it stays hidden.
  const wouldBe = ownNumbers(profile).followers ? d.for_you?.this_would_be : null;
  const reasons = d.reasons ?? [];
  const beats = d.beats?.beats ?? [];
  const made = d.how_it_was_made;
  const k = d as ReelDetail & KindInfo;
  const ref = { video_id: id, handle: d.handle, thumbnail_url: d.thumbnail_url, reach_x: d.reach_x, link: d.link, mine: d.mine, counts: d.counts };
  const verdict = breakoutLabel(d.reach_x);
  const hashtags = d.hashtags ?? [];

  const visualReasons = reasons.filter((r) => reasonGroup(r.field) === "visual");
  const audioReasons = reasons.filter((r) => reasonGroup(r.field) === "audio");
  const mood = reasons.find((r) => r.field === "emotional_angle");

  const songChips = [
    profile?.genre ? humanise(profile.genre) : null,
    made?.instrument && made.instrument !== "none" ? humanise(made.instrument) : null,
    made?.backing === "none" ? "Voice only" : made?.backing ? humanise(made.backing) : null,
    d.duration_sec != null ? fmtDuration(d.duration_sec) : null,
  ].filter((c): c is string => Boolean(c));

  const visualFacts: Fact[] = [
    { Icon: MapPin, label: "Background", value: humanise(made?.setting) },
    { Icon: Sun, label: "Light", value: humanise(made?.lighting) },
    { Icon: Type, label: "Text style", value: humanise(made?.text_style) },
    { Icon: Clock, label: "Reel length", value: fmtDuration(d.duration_sec) },
  ];
  const audioFacts: Fact[] = [
    { Icon: Music, label: "Sound", value: made?.backing === "none" ? "Voice only" : humanise(made?.backing) },
    { Icon: Guitar, label: "Instrument", value: made?.instrument === "none" ? "No instrument" : humanise(made?.instrument) },
  ];

  return (
    <>
      <ReelPlayer
        link={d.link}
        handle={d.handle}
        showOpenLink={false}
        poster={
        <div className="relative mx-auto aspect-[9/16] h-[52vh] max-h-[460px] overflow-hidden rounded-2xl bg-secondary">
          <Cover src={d.thumbnail_url} alt={`Cover of the Reel by @${d.handle}`} eager />
          {verdict && (
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary-foreground ${isBreakout(d.reach_x) ? "bg-opportunity-strong" : "bg-scrim"}`}
            >
              {verdict}
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/90 to-transparent px-3 pb-3 pt-14 text-primary-foreground">
            <h1 className="truncate text-[15px] font-bold">@{d.handle}</h1>
          </div>
        </div>
        }
      />

      <ReachMeter d={d} />

      <ReelVerdict d={k} />

      <OfferCard offer={d.offer} />

      {d.parts ? (
        <>
          <PartsCard parts={d.parts} videoId={id} handle={d.handle} />
          <Link to="/script/$id" params={{ id }} onClick={() => logEvent("make_mine", { video_id: id, card: true })} className={`${secondaryButton} w-full`}>
            <PenLine className="size-4" aria-hidden /> Plan my version of this
          </Link>
        </>
      ) : null}

      {d.deep_watch ? (
        d.parts ? (
          <Fold title="See the full breakdown" summary="Second by second, key checks, why it works" onToggle={(open) => open && logEvent("breakdown_open", { video_id: id, what: "watch" })}>
            <DeepWatch dw={d.deep_watch} music />
          </Fold>
        ) : (
          <DeepWatch dw={d.deep_watch} music />
        )
      ) : null}

      {d.for_you && (wouldBe || d.for_you.like_you_tags.length > 0) && (
        <section className="rounded-xl border border-primary/30 bg-primary-soft p-4">
          <h2 className="text-[13px] font-bold uppercase tracking-wide text-primary-strong">For you</h2>
          {wouldBe && <p className="mt-1 text-[15px] font-bold leading-snug">{wouldBe}</p>}
          {d.for_you.like_you_tags.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {d.for_you.like_you_tags.map((t) => (
                <span key={t} className="rounded-full bg-card px-2.5 py-1 text-[12px] font-semibold text-primary-strong">
                  {t}
                </span>
              ))}
            </p>
          )}
        </section>
      )}

      <section className="rounded-xl border border-border bg-card p-4" aria-label="Song">
        <div className="flex items-start gap-3">
          <SongPlayButton title={d.song} preview={d.song_preview ?? null} onYouTube={() => setYtOpen((o) => !o)} />
          <div className="min-w-0">
            <p className="truncate text-[16px] font-bold leading-snug">{d.song ?? "Song not identified"}</p>
            {(d.original_artist || mood) && (
              <p className="truncate text-[13px] text-muted-foreground">
                {[d.original_artist, mood?.sentence].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
        <BestPart hook={d.song_preview?.hook} title={d.song ?? "this song"} className="mt-3" />
        {d.song_preview?.preview_url ? (
          <p className="mt-2 text-[11.5px] text-muted-foreground">Tap ▶ to hear the original song (30-second preview from Apple Music).</p>
        ) : null}
        {ytOpen && d.song_preview?.youtube_id && (
          <div className="mt-3 overflow-hidden rounded-lg bg-black">
            <div className="relative aspect-video">
              <iframe
                className="absolute inset-0 size-full"
                src={`https://www.youtube-nocookie.com/embed/${d.song_preview.youtube_id}?autoplay=1&rel=0&playsinline=1`}
                title={`Play ${d.song ?? "the song"}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}
        {songChips.length > 0 && (
          <p className="mt-3 flex flex-wrap gap-1.5">
            {songChips.map((c) => (
              <span key={c} className="rounded-full bg-secondary px-2.5 py-1 text-[12px] font-semibold">
                {c}
              </span>
            ))}
          </p>
        )}
      </section>

      {(reasons.length > 0 || made || hashtags.length > 0) && (
        <section className="space-y-2.5">
          <h2 className={H2}>{k.kind && k.kind !== "breakout" ? "What it got right" : "Why it worked"}</h2>
          <WhySection
            title="Visuals, text & length"
            Icon={Eye}
            reasons={visualReasons}
            facts={visualFacts}
            quote={made?.first_3s_text ? { label: "Text on screen", text: made.first_3s_text } : null}
          />
          <WhySection
            title="Audio & song"
            Icon={Mic}
            reasons={audioReasons}
            facts={audioFacts}
            quote={made?.voice ? { label: "Voice", text: made.voice } : null}
          />
          {hashtags.length > 0 && (
            <article className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-[15px] font-bold">
                  <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary-strong">
                    <Hash className="size-4" aria-hidden />
                  </span>
                  Hashtags used
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(hashtags.map((h) => `#${h}`).join(" "))
                      .then(() => toast("Hashtags copied"))
                      .catch(() => toast("Couldn't copy on this phone"));
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary px-3 text-[12px] font-bold"
                >
                  <Copy className="size-3.5" aria-hidden /> Copy all
                </button>
              </div>
              <p className="mt-3 flex flex-wrap gap-1.5">
                {(allTags ? hashtags : hashtags.slice(0, 6)).map((h) => (
                  <span key={h} className="rounded-full bg-primary-soft px-2.5 py-1 text-[12px] font-semibold text-primary-strong">
                    #{h}
                  </span>
                ))}
                {hashtags.length > 6 && (
                  <button type="button" onClick={() => setAllTags((v) => !v)} className="rounded-full bg-secondary px-2.5 py-1 text-[12px] font-semibold">
                    {allTags ? "Show less" : `+${hashtags.length - 6} more`}
                  </button>
                )}
              </p>
            </article>
          )}
        </section>
      )}

      <MissedTraits d={k} />

      {beats.length > 0 && (
        <Fold title="How the Reel plays out" summary={`${beats.length} moments, start to end`}>
          <Timeline beats={beats} duration={d.duration_sec} />
          <ol className="mt-2 space-y-2">
            {beats.map((b) => (
              <li key={b.beat} className="flex gap-2.5 text-[13px] leading-snug">
                <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${BEAT_STYLE[b.beat].dot}`} aria-hidden />
                <p>
                  <span className="font-bold">{BEAT_STYLE[b.beat].name}: </span>
                  {b.what ?? b.label}
                </p>
              </li>
            ))}
          </ol>
        </Fold>
      )}

      <ReelHooks videoId={id} song={d.song} />

      {d.link && (
        <a href={d.link} target="_blank" rel="noreferrer" className="mx-auto flex min-h-11 w-fit items-center gap-1 text-[13px] font-semibold text-muted-foreground">
          Open on Instagram <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}

      <BottomDock>
        <div className="rounded-2xl border border-border bg-card p-2 shadow-lg">
          <ReactionRow mine={d.mine} counts={d.counts} onReact={(k) => void react(ref, k)} withSave />
          <Link to="/shoot/$id" params={{ id }} className={`${igButton} mt-2 h-11`}>
            <Clapperboard className="size-4" aria-hidden /> Show my shot plan
          </Link>
        </div>
      </BottomDock>
    </>
  );
}

/** The music icon on the song card. With a preview it becomes a play / pause button for the original song. */
function SongPlayButton({
  title,
  preview,
  onYouTube,
}: {
  title: string | null | undefined;
  preview: ReelDetail["song_preview"] | null;
  onYouTube: () => void;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    return () => {
      audio.current?.pause();
      if (audio.current) audio.current.src = "";
    };
  }, []);

  const plain = (
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ig-gradient text-primary-foreground">
      <Music className="size-5" aria-hidden />
    </span>
  );
  if (!preview || (!preview.preview_url && !preview.youtube_id)) return plain;

  const toggle = () => {
    if (!preview.preview_url) return onYouTube();
    if (!audio.current) {
      const a = new Audio(preview.preview_url);
      a.onended = () => setPlaying(false);
      a.onerror = () => setPlaying(false);
      audio.current = a;
    }
    const a = audio.current;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      void a.play().then(
        () => setPlaying(true),
        () => setPlaying(false),
      );
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? `Pause ${title ?? "the song"}` : `Play ${title ?? "the song"}`}
      className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-ig-gradient text-primary-foreground active:scale-95"
    >
      {preview.artwork_url && <img src={preview.artwork_url} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />}
      <span className={`relative grid size-8 place-items-center rounded-full ${preview.artwork_url ? "bg-black/55 text-white" : ""}`}>
        {playing ? <Pause className="size-4 fill-current" aria-hidden /> : <Play className="size-4 fill-current" aria-hidden />}
      </span>
    </button>
  );
}
