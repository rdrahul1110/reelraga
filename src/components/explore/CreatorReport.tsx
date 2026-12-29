import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { AskCreators, CARD, CreatorIdeas, Rows } from "@/components/explore/FirstLook";
import { CreatorsLikeYou } from "@/components/explore/CreatorsLikeYou";
import { FilmNext } from "@/components/explore/FilmNext";
import { PickCard } from "@/components/explore/PickCard";
import { ReportLoader, ThinkingCard, WaitBar } from "@/components/explore/ReportLoader";
import { APP_NICHES, nicheLabel, type HandleResult } from "@/lib/explore";
import { discoverPath, type AppNiche } from "@/lib/landing";
import { useProfile } from "@/lib/local";
import { rivalsQuery } from "@/lib/rivals";
import { askReportAgain, creatorReportQuery, filmCards, reelName, reportHeadline, reportProblem, roundViews, viewsTrend, waitStep, type CreatorReport as Report, type ReportNumbers } from "@/lib/report";

export type ReportMe = Extract<HandleResult, { ok: true }>;

/**
 * The whole report, in the order a creator reads it: what worked, how views are going, 3 Reels to film next, Reels from others, then a creator they admire.
 * `code`: the test page's code, "" for visitors. `instead`: what to show when this account can't have a report now (limits, switched off, too few Reels).
 * `like`: "Creators like you" right after the ideas, instead of asking for a name.
 */
export function CreatorReport({ me, code = "", names, n, page, like = false, instead }: { like?: boolean; me: ReportMe; code?: string; names: string[]; n: AppNiche | undefined; page: "/picks" | "/report"; instead: (reason: string, again: ReactNode) => ReactNode }) {
  const profile = useProfile();
  const navigate = useNavigate();
  const [ticked, setTicked] = useState(names);
  const likeBox = useRef<HTMLDivElement>(null), shown = names.join(","), before = useRef(shown);
  // The list and the ideas take the same place on the page: start at its top when one replaces the other.
  useEffect(() => { if (before.current !== shown) { before.current = shown; likeBox.current?.scrollIntoView({ block: "start" }); } }, [shown]);
  const client = useQueryClient();
  const options = creatorReportQuery(me.handle, code);
  const q = useQuery(options);
  const [retrying, setRetrying] = useState(false);
  const again = async () => {
    setRetrying(true);
    client.setQueryData<Report>(options.queryKey, await askReportAgain(me.handle, code));
    setRetrying(false);
  };
  const r = q.data;
  const about = me.niche ?? me.seems ?? null;
  // Looks at saved creators while the ideas are being made, so the list is there when they get to it. Not on the test page: there it would share the ideas' AI key.
  useQuery({ ...rivalsQuery(me.handle, code, true), enabled: like && !code && !names.length && Boolean(r?.ok && r.numbers) });
  if (!r || (r.ok && !r.numbers))
    return (
      <div className="pt-1">
        <h1 className="mb-1 text-[22px] font-extrabold tracking-tight">Getting to know @{me.handle}</h1>
        <WaitBar step={0} className="mb-4" />
        <ReportLoader me={me} code={code} early={r?.state === "reading" ? r.early : undefined} className="h-[calc(100dvh-19rem)] max-h-[560px] min-h-[380px]" />
      </div>
    );
  if (!r.ok) return <>{instead(r.reason, ["busy", "error", "limit"].includes(r.reason) ? <Again onClick={again} busy={retrying} /> : null)}</>;
  // Cards without a first line are left out; with none left, the page is the same as with no cards.
  const numbers = r.numbers!, cards = r.state === "reading" ? undefined : filmCards(r.cards), busy = r.state === "reading" || r.state === "thinking";
  // The ideas are ready: they lead, and the numbers fold into one line on top.
  const lead = !busy && Boolean(cards?.length), Title = lead ? "h1" : "h2";
  return (
    <>
      {lead ? <Summary key={me.handle} handle={me.handle} n={numbers} /> : <Numbers handle={me.handle} n={numbers} step={busy ? waitStep(r) : null} />}
      <section id="film" aria-labelledby="film-h" className={`scroll-mt-16 ${lead ? "" : "pt-3"}`}>
        <Title id="film-h" className={`${lead ? "text-[28px]" : "text-[26px]"} font-extrabold leading-tight tracking-tight`}>{cards?.length ? <>Film this <span className="text-pink-strong">next.</span></> : "Film these 3 Reels next"}</Title>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{cards?.length ? "An idea based on what already worked for you." : "Start from what already worked for you."}</p>
        {cards?.length ? (
          <FilmNext key={me.handle} cards={cards} usual={numbers.usual} about={about} best={me.best} />
        ) : r.state === "reading" ? (
          <ReportLoader me={me} code={code} early={r.early} className="mt-3.5 h-[420px]" />
        ) : r.state === "thinking" ? (
          <ThinkingCard handle={me.handle} code={code} numbers={numbers} />
        ) : (
          <div className={`mt-3.5 ${CARD}`}>
            <p className="text-[15px]">{reportProblem(r.reason)}</p>
            {r.reason !== "none_good" && <Again onClick={again} busy={retrying} />}
          </div>
        )}
      </section>

      {like && !busy && (
        <div ref={likeBox} className="scroll-mt-16 space-y-3.5">
          {names.length ? (
            <CreatorIdeas r={me} names={names} n={n} page={page} code={code} onChange={() => void navigate({ to: page, search: { h: me.handle, ...(n ? { n } : {}) }, resetScroll: false })} />
          ) : (
            <CreatorsLikeYou handle={me.handle} code={code} about={about} n={n} page={page} backup={!cards?.length} ticked={ticked} onTick={setTicked} />
          )}
        </div>
      )}

      {/* Other creators come after the ideas: until then there is nothing here to wander off to. */}
      {!busy && me.niche && me.picks.length > 0 && (
        <section className="pt-3">
          <h2 className="text-[19px] font-extrabold tracking-tight">{nicheLabel(me.niche)} Reels that did very well</h2>
          <p className="mt-0.5 text-[14.5px] text-muted-foreground">From other creators. Open one to see why it worked.</p>
          <details className="[&_summary::-webkit-details-marker]:hidden">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[14px] font-semibold text-muted-foreground underline underline-offset-4">Not {nicheLabel(me.niche)}?</summary>
            <div className="flex flex-wrap gap-2 pb-2">
              {APP_NICHES.filter((x) => x.id !== me.niche).map((x) => (
                <Link key={x.id} to={page} search={{ h: me.handle, n: x.id }} resetScroll={false} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-card px-4 text-[14px] font-semibold active:scale-[0.98]">{x.label}</Link>
              ))}
            </div>
          </details>
          <div className="space-y-2.5">{me.picks.slice(0, 3).map((p) => <PickCard key={p.video_id} r={p} from="handle" />)}</div>
          <Link to={discoverPath(me.niche, Boolean(profile?.genre))} className="mt-2.5 flex min-h-12 items-center justify-center rounded-xl border border-foreground/40 bg-card text-[15px] font-bold active:scale-[0.99]">See all {nicheLabel(me.niche)} Reels</Link>
        </section>
      )}

      {busy || like ? null : names.length ? <CreatorIdeas r={me} names={names} n={n} page={page} code={code} /> : <AskCreators handle={me.handle} names={names} about={about} n={n} page={page} onDone={() => {}} />}

      <p className="text-[13px] leading-relaxed text-muted-foreground">From the last {numbers.total} Reels that are at least 2 days old. This is a clue, not a promise of views.</p>
      {!busy && page === "/report" && <Link to="/report" className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">Try another account</Link>}
    </>
  );
}

function Again({ onClick, busy }: { onClick: () => void; busy: boolean }) {
  return <button type="button" onClick={onClick} disabled={busy} className="mt-1 min-h-11 text-[15px] font-semibold underline underline-offset-4">{busy ? "Trying again…" : "Try again"}</button>;
}

/** After the ideas are ready: who this is and their usual views in one line. "Your numbers" opens the full numbers right below. */
function Summary({ handle, n }: { handle: string; n: ReportNumbers }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-[14px] leading-snug text-muted-foreground">
          <span className="block truncate font-semibold text-foreground">@{handle}</span>
          {Number.isFinite(n.usual) && n.usual > 0 && <span className="block tabular-nums">Usually about {roundViews(n.usual)} views</span>}
        </p>
        <button type="button" aria-expanded={open} aria-controls="your-numbers" onClick={() => setOpen((o) => !o)} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[14.5px] font-bold text-pink-strong underline underline-offset-4">
          Your numbers <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </div>
      <div id="your-numbers" hidden={!open} className="pb-2 pt-2"><Numbers handle={handle} n={n} step={null} folded /></div>
    </div>
  );
}

/** `folded`: inside "Your numbers", under the summary line, where the page already has its title. */
function Numbers({ handle, n, step, folded = false }: { handle: string; n: ReportNumbers; step: 0 | 1 | 2 | null; folded?: boolean }) {
  const rows = (list: ReportNumbers["best"]) => list.map((x) => ({ ...x, name: reelName(x), link: step === null ? x.link : null }));
  const l = n.lately, trend = l && viewsTrend(l);
  return (
    <section aria-labelledby="report-h" className="space-y-3.5">
      {folded ? (
        <h2 id="report-h" className="text-balance text-[19px] font-extrabold leading-snug tracking-tight">{reportHeadline(n)}</h2>
      ) : (
        <div>
          <p className="text-[14px] text-muted-foreground">@{handle}</p>
          <h1 id="report-h" className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">{reportHeadline(n)}</h1>
          {step !== null && <WaitBar step={step} className="mt-2.5" />}
          <a href="#film" className="mt-1 inline-flex min-h-11 items-center text-[15px] font-bold text-pink-strong underline underline-offset-4">{step === null ? "See the Reels to film next" : "See what we're watching"}</a>
        </div>
      )}
      <div className={CARD}>
        <Rows title={`Your best ${n.best.length}`} list={rows(n.best)} strong />
        <Rows title="Your usual ones" list={rows(n.usual_ones)} />
      </div>
      {l && (
        <div className={CARD}>
          <h2 className="text-[19px] font-extrabold tracking-tight">{trend === "up" ? "Your views are going up" : trend === "down" ? "Your views are going down" : "Your views are steady"}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div><dt className="text-[14px] text-muted-foreground">Before</dt><dd className="text-[26px] font-extrabold leading-tight tabular-nums">{roundViews(l.before)}</dd></div>
            <div><dt className="text-[14px] text-muted-foreground">Your last {l.n} Reels</dt><dd className={`text-[26px] font-extrabold leading-tight tabular-nums ${trend === "steady" ? "" : "text-pink-strong"}`}>{roundViews(l.now)}</dd></div>
          </dl>
          {l.did !== null && <p className="mt-2.5 text-[15px]">{l.did === 0 ? "None" : l.did} of your last {l.n} Reels used your best idea.</p>}
        </div>
      )}
    </section>
  );
}
