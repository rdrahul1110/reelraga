import { useQuery } from "@tanstack/react-query";
import { AgeBadge } from "@/components/reel/AgeBadge";
import { Cover } from "@/components/reel/Cover";
import { Frame } from "@/components/script/ShotFrame";
import { Skeleton } from "@/components/ui/skeleton";
import { useMotion, useScene } from "@/components/landing/scene";
import { APP_NICHES } from "@/lib/explore";
import { BREAKOUT_REACH, fmtCount, fmtClock, fmtLakh, fmtReach } from "@/lib/format";
import {
  ACCOUNT, CAPTIONS, DEEP, HOOKS, LONG_STARTS, LOOK, PARTS, QUICK, REEL_SEC, RESULT_REELS, SCRIPTS, SHORT_STARTS, WATCHED_REEL,
  at as entry, homeShowcaseQuery, median, reached, type Moment, type ShowReel,
} from "@/lib/homeShowcase";

const fade = "transition-opacity duration-500";
const HUGE = 1_000_000;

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
  const [ref, t] = useScene<HTMLDivElement>(40, 4, 33);
  const { playing } = useMotion();
  const reel = useQuery(homeShowcaseQuery).data?.reels[WATCHED_REEL];
  const deep = t >= 15;
  const quickAt = reached([1, 4, 7], t);
  const deepAt = reached([16, 19, 22, 25, 28], t);
  const sec = (deep ? entry(DEEP, deepAt) : entry(QUICK, quickAt)).sec;
  const caption = entry(CAPTIONS, reached(CAPTIONS.map((c) => c.sec), sec)).text;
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
        <div className={`mt-auto rounded-[15px] bg-pink-soft px-4 py-3.5 text-foreground ${fade} ${(t >= 10 && !deep) || t >= 31 ? "opacity-100" : "opacity-35"}`}>
          <span className="text-[14px] font-bold text-pink-strong">Use it in your next Reel</span>
          <p className="mt-0.5 min-h-[46px] text-[17px] font-bold leading-[1.35]">{deep ? "Time your main action to the beat drop." : "Open with an excuse your viewers use too."}</p>
        </div>
      </div>
    </div>
  );
}

/** One creator's Reels as bars, then first lines made from the best three. */
export function IdeasScene() {
  const [ref, t] = useScene<HTMLDivElement>(36, 5, 27);
  const data = useQuery(homeShowcaseQuery).data;
  const views = data?.account ?? [];
  const best = Math.max(1, ...views);
  const third = [...views].sort((a, b) => b - a)[2] ?? Infinity;
  const usual = median(views);
  const followers = data?.reels[entry(HOOKS, 0).id]?.followers;
  const shown = reached([5, 8, 11], t);
  const filled = reached([16, 21, 26], t);
  const on = filled < 0 ? shown : filled;
  return (
    <div ref={ref} className="flex flex-col gap-[18px] rounded-[26px] bg-card px-5 py-[22px] text-foreground">
      <div className="flex flex-wrap items-end gap-x-7 gap-y-4">
        <div className="flex-[1_1_170px]">
          <b className="text-[17px]">@{ACCOUNT}</b>
          <p className="mb-2.5 mt-0.5 min-h-[21px] text-[14px] text-muted-foreground">{views.length > 0 && `${followers ? `${followers.toLocaleString("en-IN")} followers, ` : ""}${views.length} Reels`}</p>
          <b className="block min-h-[50px] text-[50px] leading-none tracking-[-0.05em]">{usual > 0 && fmtReach(best / usual)}</b>
          <span className="text-[14px] text-muted-foreground">best Reel against the usual</span>
        </div>
        <div className="flex h-32 flex-[2.2_1_260px] items-end gap-0.5 border-b-[1.5px] border-foreground/30">
          {views.map((v, i) => (
            <span
              key={i}
              className={`flex-1 rounded-t ${v >= third && t >= 4 ? "bg-pink-strong" : "bg-foreground/25"}`}
              style={{ height: t < 1 ? "2%" : `${Math.max(2, (v / best) * 100)}%`, transition: t < 1 ? "none" : `height 0.7s ease ${i * 0.03}s, background-color 0.4s ease` }}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2.5">
        {HOOKS.map((h, i) => {
          const reel = data?.reels[h.id];
          return (
            <div key={h.id} className={`flex min-h-28 items-center gap-3.5 rounded-[17px] border-[1.5px] p-[9px] pr-3.5 transition-colors duration-500 ${i === on ? "border-pink-strong bg-pink-soft" : "border-border bg-card"}`}>
              <span className="h-[82px] w-[62px] shrink-0 overflow-hidden rounded-[10px] bg-ink">
                <Shot reel={reel} />
              </span>
              <div className={`min-w-0 ${fade} ${i <= shown ? "opacity-100" : "opacity-35"}`}>
                <span className="text-[14px] font-bold text-pink-strong">{reel ? `From the ${fmtLakh(reel.views)} Reel` : "\u00a0"}</span>
                <p className="mt-0.5 text-[17px] font-bold leading-[1.36] tracking-tight">
                  {h.parts.map((p, k) =>
                    typeof p === "string" ? (
                      p
                    ) : (
                      <span key={k} className={`border-b-2 border-pink-strong ${i <= filled ? "text-pink-strong" : "border-dashed"}`}>
                        {p[i <= filled ? 1 : 0]}
                      </span>
                    ),
                  )}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const SCRIPT_LOOP = 44;
/** A first line grows into a script, turns English, then gets shorter. */
export function ScriptScene() {
  const [ref, t] = useScene<HTMLDivElement>(SCRIPT_LOOP * SCRIPTS.length, 4, 18);
  const { playing } = useMotion();
  const c = t % SCRIPT_LOOP;
  const s = entry(SCRIPTS, Math.floor(t / SCRIPT_LOOP));
  const english = c >= 20;
  const short = c >= 31;
  const lines = english ? s.english : s.hinglish;
  const starts = short ? SHORT_STARTS : LONG_STARTS;
  const at = reached([4, 7, 10, 13], c);
  return (
    <div ref={ref} className="flex flex-col gap-3.5 rounded-[26px] bg-secondary p-5 text-foreground">
      <div className="rounded-[17px] border-2 border-pink-strong bg-card px-[18px] py-[15px]">
        <span className="text-[14px] font-bold text-pink-strong">Your line, {s.niche}</span>
        <p className="mt-1 min-h-[54px] text-[20px] font-bold leading-[1.35] tracking-tight">
          <Typed text={entry(lines, 0)} on={c >= 1 && c !== 20} />
          {playing && <span className="inline-block h-[1em] w-0.5 animate-[blink_1s_steps(2,jump-none)_infinite] bg-pink-strong align-[-0.12em]" />}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex-[1_1_210px]">
          <Labels names={["Hinglish", "English"]} at={english ? 1 : 0} />
        </div>
        <div className="flex-[1_1_190px]">
          <Labels names={["Longer", "Shorter"]} at={short ? 1 : 0} />
        </div>
        <b className="text-[17px] tabular-nums">{short ? "16 sec" : "23 sec"}</b>
      </div>
      <div className="flex min-h-[424px] flex-col rounded-[17px] bg-card px-[18px] py-1 sm:min-h-0">
        {PARTS.map((part, i) => (
          <div key={part} className={`flex min-h-[84px] gap-3.5 py-[13px] ${fade} ${i ? "border-t border-border" : ""} ${short && i === 2 ? "opacity-15" : i <= at ? "opacity-100" : "opacity-40"}`}>
            <b className="w-[38px] shrink-0 pt-px text-[14px] tabular-nums text-pink-strong">{fmtClock(entry(starts, i))}</b>
            <div>
              <span className="text-[14px] text-muted-foreground">{part}</span>
              <p className="mt-0.5 text-[18px] font-semibold leading-[1.35]">
                <Typed text={entry(lines, i)} on={i <= at && c !== 20} />
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const SHOT_TICKS = 6;
/** The shot list, one shot at a time, with the words lighting up as in practice mode. */
export function FilmScene() {
  const loop = SHOT_TICKS * PARTS.length;
  const [ref, t] = useScene<HTMLDivElement>(loop * SCRIPTS.length, 1, 3);
  const s = entry(SCRIPTS, Math.floor(t / loop));
  const now = Math.floor((t % loop) / SHOT_TICKS);
  const said = entry(s.hinglish, now).split(" ");
  const lit = Math.ceil((((t % loop) % SHOT_TICKS) + 1) / (SHOT_TICKS - 1) * said.length);
  return (
    <div ref={ref} className="flex flex-wrap items-center gap-[22px] rounded-[26px] bg-ink-raised px-5 py-[22px] text-ink-foreground">
      <div className="flex flex-[1.25_1_270px] flex-col gap-2">
        {s.shots.map((x, i) => (
          <div key={i} className={`flex min-h-[98px] items-center gap-3.5 rounded-2xl p-[9px] pr-[13px] transition-colors duration-500 ${i === now ? "bg-card text-foreground" : "text-ink-foreground/80"}`}>
            <Frame shot={{ size: x.size, layout: "full" }} className="h-20 w-[45px] shrink-0 rounded-[9px]" />
            <div>
              <span className={`text-[14px] font-bold ${i === now ? "text-pink-strong" : "text-pink-bright"}`}>
                Shot {i + 1}, {fmtClock(entry(LONG_STARTS, i))}
              </span>
              <p className="mt-0.5 text-[16px] font-semibold leading-[1.38]">{x.text}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-[1_1_230px] flex-col items-center gap-3.5">
        <div className="relative aspect-[9/16] w-full max-w-[250px] overflow-hidden rounded-[32px] border-[6px] border-black bg-black">
          <Frame shot={{ size: entry(s.shots, now).size, layout: "full" }} className="absolute inset-0 size-full" />
          <p className="absolute inset-x-0 bottom-0 min-h-24 bg-black/75 px-3 pb-4 pt-[13px] text-center text-[17px] font-bold leading-[1.35]">
            <span className="text-teleprompter">{said.slice(0, lit).join(" ")}</span> {said.slice(lit).join(" ")}
          </p>
        </div>
        <div className="flex w-full max-w-[250px] gap-1">
          {s.shots.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded transition-colors ${i === now ? "bg-ig-pink" : i < now ? "bg-ink-foreground/80" : "bg-ink-foreground/25"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

const CLIMB = [0.002, 0.006, 0.013, 0.12, 0.45, 1];
/** Views climbing on three real Reels until each passes 5× its creator's followers. */
export function ResultScene() {
  const [ref, t] = useScene<HTMLDivElement>(26, 5, 23);
  const reels = useQuery(homeShowcaseQuery).data?.reels;
  return (
    <div ref={ref} className="grid grid-cols-3 gap-3">
      {RESULT_REELS.map((id, i) => {
        const r = reels?.[id];
        const step = t - 1 - i * 5;
        const views = r && step >= 0 ? r.views * entry(CLIMB, step) : 0;
        const goal = (r?.followers ?? HUGE) * BREAKOUT_REACH;
        const hit = views >= goal;
        return (
          <div key={id} className="flex min-w-0 flex-col gap-2.5">
            <div className="relative aspect-[9/14] overflow-hidden rounded-[18px] bg-ink">
              <Shot reel={r} />
              <span
                className={`absolute inset-x-2 bottom-2 rounded-[11px] bg-pink-strong py-[9px] text-center text-[15px] font-extrabold text-primary-foreground transition-[opacity,scale] duration-300 ${hit ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
              >
                Breakout
              </span>
            </div>
            <b className="whitespace-nowrap text-[clamp(20px,2.6vw,30px)] leading-none tracking-tight tabular-nums">{fmtLakh(views)}</b>
            <span className="h-2 overflow-hidden rounded-full bg-border">
              <span className="block h-full bg-pink-strong transition-[width] duration-500" style={{ width: `${Math.min(100, (views / goal) * 100)}%` }} />
            </span>
            <span className="truncate text-[14px] leading-[1.35] text-muted-foreground">
              {r ? `${fmtCount(r.followers)} followers` : "\u00a0"}
              <br />
              {r ? `@${r.handle}` : "\u00a0"}
            </span>
          </div>
        );
      })}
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
  return (
    <div ref={ref} className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {APP_NICHES.map((n, i) => (
          <span key={n.id} className={`rounded-full px-[17px] py-[11px] text-[15px] font-bold transition-colors duration-300 ${i === at ? "bg-ink text-ink-foreground" : "bg-secondary text-foreground/75"}`}>
            {n.label}
          </span>
        ))}
      </div>
      {/* Every niche sits in the same place, so the covers are ready and the page never jumps. */}
      <div className="grid">
        {APP_NICHES.map((n, i) => {
          const list: (ShowReel | undefined)[] = data?.trending?.[n.id] ?? (data ? [] : [undefined, undefined, undefined, undefined]);
          return (
            <div key={n.id} className={`col-start-1 row-start-1 grid grid-cols-2 content-start gap-x-3.5 gap-y-[18px] md:grid-cols-4 ${fade} ${i === at ? "opacity-100" : "opacity-0"}`}>
              {list.map((r, k) => (
                <div key={r?.video_id ?? k} className="flex min-w-0 flex-col gap-2">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-[18px] bg-ink">
                    <Shot reel={r} />
                    <AgeBadge postedAt={r?.posted_at} className="absolute left-2 top-2" />
                  </div>
                  <div className="min-w-0">
                    <b className="text-[21px] tracking-tight">{r ? `${fmtLakh(r.views)} views` : "\u00a0"}</b>
                    <span className="block truncate text-[14px] text-muted-foreground">{r ? `@${r.handle}, ${fmtCount(r.followers)} followers` : "\u00a0"}</span>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      {data && data.songs.length > 0 && (
        <div className="grid gap-2.5 md:grid-cols-3">
          {data.songs.map((s, i) => {
            const on = Math.floor(t / 4) % data.songs.length === i;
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
  );
}
