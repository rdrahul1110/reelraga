import { useQuery } from "@tanstack/react-query";
import { AgeBadge } from "@/components/reel/AgeBadge";
import { Cover } from "@/components/reel/Cover";
import { Frame } from "@/components/script/ShotFrame";
import { Skeleton } from "@/components/ui/skeleton";
import { useMotion, useScene } from "@/components/landing/scene";
import { APP_NICHES } from "@/lib/explore";
import { BREAKOUT_REACH, fmtCount, fmtClock, fmtLakh, fmtReach } from "@/lib/format";
import { ACCOUNT, CAPTIONS, DEEP, IDEAS, LONG_STARTS, LOOK, PARTS, QUICK, REEL_SEC, RESULT_REEL, SCRIPTS, SHORT_STARTS, WATCHED_REEL, at as entry, homeShowcaseQuery, median, reached, type Moment, type ShowReel } from "@/lib/homeShowcase";

const fade = "transition-opacity duration-500";

export const ExampleTag = () => <span className="shrink-0 rounded-full border border-border bg-card px-2.5 py-1 text-[13px] font-semibold text-foreground/75">Example</span>;

/** A cover, or a quiet block while the numbers load. */
function Shot({ reel, eager = false }: { reel: ShowReel | undefined; eager?: boolean }) {
  return reel ? <Cover src={reel.thumb} alt="" eager={eager} /> : <Skeleton className="size-full rounded-none" />;
}

/** Labels that look like the app's switches but only show which one is on. */
function Labels({ names, at, dark = false }: { names: string[]; at: number; dark?: boolean }) {
  return (
    <div className={`flex gap-1 rounded-[13px] p-1 ${dark ? "bg-ink-line" : "bg-secondary"}`}>
      {names.map((n, i) => (
        <span
          key={n}
          className={`grid min-h-[38px] flex-1 place-items-center whitespace-nowrap rounded-[10px] px-3 text-[15px] font-bold transition-colors duration-300 ${
            i === at ? (dark ? "bg-card text-foreground" : "bg-ink text-ink-foreground") : dark ? "text-ink-foreground" : "text-foreground/75"
          }`}
        >
          {n}
        </span>
      ))}
    </div>
  );
}

/** Words that appear one after another; before that they are faint, so the page never looks empty. */
function Typed({ text, on }: { text: string; on: boolean }) {
  return text.split(" ").map((w, i) => (
    <span key={i} style={{ opacity: on ? 1 : 0.28, transition: on ? `opacity 0.25s ease ${i * 0.09}s` : "none" }}>
      {w}{" "}
    </span>
  ));
}

function Moments({ list, at, shown, children }: { list: Moment[]; at: number; shown: boolean; children?: React.ReactNode }) {
  return (
    <div className={`col-start-1 row-start-1 flex flex-col ${fade} ${shown ? "opacity-100" : "opacity-0"}`}>
      {list.map((m, i) => (
        <div key={m.sec} className={`flex gap-2.5 rounded-[13px] px-[11px] py-[9px] transition-[opacity,background-color] duration-500 ${i <= at ? "opacity-100" : "opacity-35"} ${i === at ? "bg-ink-line" : ""}`}>
          <span className="w-[34px] shrink-0 pt-px text-[14px] font-bold tabular-nums text-pink-bright">{fmtClock(m.sec)}</span>
          <span className="flex flex-col gap-0.5">
            <b className="text-[16px] leading-[1.3] tracking-tight">{m.title}</b>
            <span className="text-[14px] leading-[1.38] text-ink-foreground/80">{m.text}</span>
          </span>
        </div>
      ))}
      {children}
    </div>
  );
}

/** Quick watch, then Deep watch, on one real Reel. */
export function WatchScene() {
  const [ref, t] = useScene<HTMLDivElement>(32, 4, 27);
  const { playing } = useMotion();
  const reel = useQuery(homeShowcaseQuery).data?.reels[WATCHED_REEL];
  const deep = t >= 15;
  const quickAt = reached([1, 4, 7], t);
  const deepAt = reached([16, 20, 24], t);
  const sec = (deep ? entry(DEEP, deepAt) : entry(QUICK, quickAt)).sec;
  const caption = entry(
    CAPTIONS,
    reached(
      CAPTIONS.map((c) => c.sec),
      sec,
    ),
  ).text;
  return (
    <div ref={ref} className="flex flex-wrap gap-3.5 rounded-[26px] bg-ink-raised p-3.5 text-ink-foreground">
      <div className="relative min-h-[400px] flex-[1_1_230px] overflow-hidden rounded-[17px] bg-ink-line">
        <div className="absolute inset-0">
          <Shot reel={reel} />
        </div>
        {playing && <span className="animate-scan absolute inset-x-0 top-0 h-[3px] bg-ig-pink" />}
        {reel && <span className="absolute left-2.5 top-2.5 rounded-[10px] bg-card px-[11px] py-1.5 text-[15px] font-extrabold text-foreground">{fmtLakh(reel.views)} views</span>}
        <div className="absolute inset-x-0 bottom-0 bg-ink/90 px-3.5 pb-[15px] pt-[13px]">
          <p className="text-[13px] text-ink-foreground/80">{reel ? `@${reel.handle}${reel.followers ? `, ${reel.followers.toLocaleString("en-IN")} followers` : ""}` : "\u00a0"}</p>
          <p className="mb-2.5 mt-1.5 min-h-[44px] text-[16px] font-semibold leading-[1.38]">{caption}</p>
          <div className="flex items-center gap-2.5">
            <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-ink-foreground/30">
              <span className="block h-full bg-ig-pink transition-[width] duration-1000" style={{ width: `${Math.max(3, (sec / REEL_SEC) * 100)}%` }} />
            </span>
            <span className="text-[13px] tabular-nums">{fmtClock(sec)}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-[1.35_1_290px] flex-col gap-2.5">
        <Labels names={["Quick watch", "Deep watch"]} at={deep ? 1 : 0} dark />
        <div className="grid">
          <Moments list={QUICK} at={quickAt} shown={!deep}>
            <div className={`mt-3.5 border-t border-ink-line px-[11px] pt-4 ${fade} ${t >= 9 ? "opacity-100" : "opacity-35"}`}>
              <b className="text-[16px]">The look</b>
              <div className="mt-2.5 flex flex-wrap gap-[7px]">
                {LOOK.map((x) => (
                  <span key={x} className="rounded-full bg-ink-line px-3 py-[7px] text-[14px] font-semibold">
                    {x}
                  </span>
                ))}
              </div>
            </div>
          </Moments>
          <Moments list={DEEP} at={deepAt} shown={deep} />
        </div>
      </div>
    </div>
  );
}

/** What the report says about one real account, then three first lines made from its best Reels. */
export function IdeasScene() {
  const [ref, t] = useScene<HTMLDivElement>(24, 3, 11);
  const data = useQuery(homeShowcaseQuery).data;
  const views = data?.account ?? [];
  const usual = median(views);
  const on = reached([2, 8, 14], t);
  return (
    <div ref={ref} className="flex flex-col gap-4 rounded-[26px] bg-card p-5 text-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[14px] text-muted-foreground">@{ACCOUNT}</span>
          <p className="min-h-[56px] text-[21px] sm:min-h-[28px] font-extrabold leading-[1.3] tracking-tight">{usual > 0 && `Best Reel got ${fmtReach(Math.max(...views) / usual)} the usual views`}</p>
        </div>
        <ExampleTag />
      </div>
      {IDEAS.map((h, i) => {
        const reel = data?.reels[h.id];
        return (
          <div key={h.id} className={`flex items-center gap-3.5 rounded-[17px] p-2.5 pr-3.5 transition-colors duration-500 ${i === on ? "bg-pink-soft" : "bg-secondary"}`}>
            <span className="h-[82px] w-[62px] shrink-0 overflow-hidden rounded-[10px] bg-ink">
              <Shot reel={reel} />
            </span>
            <div className="min-w-0">
              <span className={`text-[14px] font-semibold ${i === on ? "text-pink-strong" : "text-foreground/75"}`}>{reel ? `From the ${fmtLakh(reel.views)} Reel` : "\u00a0"}</span>
              <p className="mt-0.5 text-[17px] font-bold leading-[1.36] tracking-tight">{h.line}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const SCRIPT_LOOP = 30;
/** A first line grows into a script, then gets shorter. */
export function ScriptScene() {
  const [ref, t] = useScene<HTMLDivElement>(SCRIPT_LOOP * SCRIPTS.length, 4, 16);
  const c = t % SCRIPT_LOOP;
  const s = entry(SCRIPTS, Math.floor(t / SCRIPT_LOOP));
  const short = c >= 20;
  const starts = short ? SHORT_STARTS : LONG_STARTS;
  const at = reached([2, 5, 8, 11], c);
  return (
    <div ref={ref} className="flex flex-col gap-4 rounded-[26px] bg-secondary p-5 text-foreground">
      <div className="flex items-center justify-between gap-3">
        <b className="text-[17px]">
          {s.niche}, in {s.language}
        </b>
        <ExampleTag />
      </div>
      <div className="flex flex-col rounded-[17px] bg-card px-[18px] py-1">
        {PARTS.map((part, i) => (
          <div key={part} className={`flex min-h-[74px] items-center gap-3.5 py-3 ${fade} ${i ? "border-t border-border" : ""} ${short && i === 2 ? "opacity-15" : i <= at ? "opacity-100" : "opacity-40"}`}>
            <b className="w-[38px] shrink-0 text-[14px] tabular-nums text-pink-strong">{fmtClock(entry(starts, i))}</b>
            <p className="text-[18px] font-semibold leading-[1.35]">
              <Typed text={entry(s.lines, i)} on={i <= at} />
            </p>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3.5">
        <div className="flex-1">
          <Labels names={["Longer", "Shorter"]} at={short ? 1 : 0} />
        </div>
        <b className="w-[60px] text-right text-[17px] tabular-nums">{short ? "16 sec" : "23 sec"}</b>
      </div>
    </div>
  );
}

const SHOT_TICKS = 6;
/** Three of the four parts, as in the shorter script. */
const FILMED = [0, 1, 3];
/** The shot list, one shot at a time, with the words lighting up as in practice mode. */
export function FilmScene() {
  const loop = SHOT_TICKS * FILMED.length;
  const [ref, t] = useScene<HTMLDivElement>(loop * SCRIPTS.length, 1, 3);
  const s = entry(SCRIPTS, Math.floor(t / loop));
  const now = Math.floor((t % loop) / SHOT_TICKS);
  const shots = FILMED.map((i) => entry(s.shots, i));
  const said = entry(s.lines, entry(FILMED, now)).split(" ");
  const lit = Math.ceil(((((t % loop) % SHOT_TICKS) + 1) / (SHOT_TICKS - 1)) * said.length);
  return (
    <div ref={ref} className="flex flex-wrap items-center gap-[22px] rounded-[26px] bg-ink-raised px-5 py-[22px] text-ink-foreground">
      <div className="flex flex-[1.25_1_270px] flex-col gap-2">
        {shots.map((x, i) => (
          <div key={i} className={`flex min-h-[98px] items-center gap-3.5 rounded-2xl p-[9px] pr-[13px] transition-colors duration-500 ${i === now ? "bg-card text-foreground" : "text-ink-foreground/80"}`}>
            <Frame shot={{ size: x.size, layout: "full" }} className="h-20 w-[45px] shrink-0 rounded-[9px]" />
            <div>
              <span className={`text-[14px] font-bold ${i === now ? "text-pink-strong" : "text-pink-bright"}`}>
                Shot {i + 1}, {fmtClock(entry(SHORT_STARTS, entry(FILMED, i)))}
              </span>
              <p className="mt-0.5 text-[16px] font-semibold leading-[1.38]">{x.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-[1_1_230px] flex-col items-center gap-3.5">
        <div className="relative aspect-[9/16] w-full max-w-[250px] overflow-hidden rounded-[32px] border-[6px] border-black bg-black">
          <Frame shot={{ size: entry(shots, now).size, layout: "full" }} className="absolute inset-0 size-full" />
          <p className="absolute inset-x-0 bottom-0 min-h-24 bg-black/75 px-3 pb-4 pt-[13px] text-center text-[17px] font-bold leading-[1.35]">
            <span className="text-teleprompter">{said.slice(0, lit).join(" ")}</span> {said.slice(lit).join(" ")}
          </p>
        </div>
        <div className="flex w-full max-w-[250px] gap-1">
          {shots.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded transition-colors ${i === now ? "bg-ig-pink" : i < now ? "bg-ink-foreground/80" : "bg-ink-foreground/25"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The check-in, as in the app: type in your views and see how the Reel did. A real Reel's numbers. */
export function ResultScene() {
  const [ref, t] = useScene<HTMLDivElement>(22, 0, 14);
  const r = useQuery(homeShowcaseQuery).data?.reels[RESULT_REEL];
  const all = r ? r.views.toLocaleString("en-IN") : "";
  const typed = all.slice(0, Math.max(0, t - 1) * 2);
  const done = r !== undefined && t >= 8;
  const target = r?.followers ? r.followers * BREAKOUT_REACH : null;
  return (
    <div ref={ref} className="mx-auto flex max-w-[600px] items-stretch gap-4 rounded-[26px] bg-card p-4 text-foreground sm:gap-6 sm:p-5">
      <div className="relative w-[36%] shrink-0 overflow-hidden rounded-[17px] bg-ink">
        <Shot reel={r} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 py-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[14px] text-muted-foreground">{r ? `@${r.handle}` : "\u00a0"}</span>
          <ExampleTag />
        </div>
        <div>
          <span className="text-[14px] font-bold">Views on your Reel</span>
          <p className="mt-1.5 flex h-12 items-center rounded-lg border border-input px-3 text-[18px] font-bold tabular-nums">{typed || "\u00a0"}</p>
        </div>
        <div className={`rounded-2xl bg-opportunity-soft p-4 text-center ${fade} ${done ? "opacity-100" : "opacity-0"}`}>
          <p className="text-[clamp(22px,3vw,30px)] font-extrabold leading-tight tracking-tight text-opportunity-strong">Breakout!</p>
          <span className="mt-3 block h-3 overflow-hidden rounded-full bg-card">
            <span className="block h-full rounded-full bg-opportunity-strong transition-[width] duration-1000" style={{ width: done ? "100%" : "0%" }} />
          </span>
          <p className="mt-2 text-[14px] leading-snug text-foreground/75">{r && target ? `${fmtCount(r.views)} of your ${fmtCount(target)} target (5× your followers)` : "\u00a0"}</p>
        </div>
      </div>
    </div>
  );
}

const NICHE_TICKS = 8;
/** What is taking off, one niche after another, with songs below. */
export function TrendingScene() {
  const [ref, t] = useScene<HTMLDivElement>(NICHE_TICKS * APP_NICHES.length, 0, 0);
  const { playing } = useMotion();
  const data = useQuery(homeShowcaseQuery).data;
  const at = Math.floor(t / NICHE_TICKS);
  const songs = data?.songs.slice(0, 2) ?? [];
  return (
    <div ref={ref} className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {APP_NICHES.map((n, i) => (
          <span key={n.id} className={`rounded-full px-[17px] py-[11px] text-[15px] font-bold transition-colors duration-300 ${i === at ? "bg-ink text-ink-foreground" : "bg-secondary text-foreground/75"}`}>
            {n.label}
          </span>
        ))}
      </div>
      <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-[2fr_1fr]">
        {/* Every niche sits in the same place, so the covers are ready and the page never jumps. */}
        <div className="grid">
          {APP_NICHES.map((n, i) => {
            const list: (ShowReel | undefined)[] = data?.trending?.[n.id]?.slice(0, 3) ?? (data ? [] : [undefined, undefined, undefined]);
            return (
              <div key={n.id} className={`col-start-1 row-start-1 grid grid-cols-3 content-start gap-x-2.5 md:gap-x-3.5 ${fade} ${i === at ? "opacity-100" : "opacity-0"}`}>
                {list.map((r, k) => (
                  <div key={r?.video_id ?? k} className="flex min-w-0 flex-col gap-2">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-ink">
                      <Shot reel={r} />
                      <AgeBadge postedAt={r?.posted_at} className="absolute left-2 top-2" />
                    </div>
                    <div className="min-w-0">
                      <b className="block text-[clamp(15px,2vw,21px)] leading-tight tracking-tight">{r ? `${fmtLakh(r.views)} views` : "\u00a0"}</b>
                      <span className="block truncate text-[14px] text-muted-foreground">{r ? `${fmtCount(r.followers)} followers` : "\u00a0"}</span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {songs.length > 0 && (
          <div className="grid gap-2.5">
            <b className="text-[15px]">Songs for singing and guitar</b>
            {songs.map((s, i) => {
              const on = Math.floor(t / 4) % songs.length === i;
              return (
                <div key={s.title} className={`flex items-center gap-3.5 rounded-2xl p-[13px] transition-colors duration-500 ${on ? "bg-pink-soft" : "bg-secondary"}`}>
                  <span className="flex size-[46px] shrink-0 items-center justify-center gap-[3px] rounded-xl bg-pink-strong">
                    {[0, 0.3, 0.5].map((d) => (
                      <i key={d} className="animate-eq block h-5 w-1 origin-bottom rounded-sm bg-primary-foreground" style={{ animationDelay: `-${d}s`, animationPlayState: on && playing ? "running" : "paused" }} />
                    ))}
                  </span>
                  <div className="min-w-0">
                    <b className="text-[17px]">{s.title}</b>
                    <p className="text-[14px] text-foreground/75">
                      Best part: {fmtClock(s.start_sec)} to {fmtClock(s.end_sec)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
