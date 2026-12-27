import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Loader2 } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { AskCreators, CARD, CreatorIdeas, Rows } from "@/components/explore/FirstLook";
import { PickCard } from "@/components/explore/PickCard";
import { ReportLoader, ThinkingCard, WaitBar } from "@/components/explore/ReportLoader";
import { APP_NICHES, cleanHandle, handleOk, handlePicksQuery, isAppNiche, namesFrom, nicheLabel, stillReading, type HandleResult } from "@/lib/explore";
import { startScriptWith } from "@/lib/firstLook";
import { markMyDevice } from "@/lib/invite";
import { discoverPath, type AppNiche } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";
import { askReportAgain, cardReason, cardTag, creatorReportQuery, reelName, reportCodeStore, reportHeadline, roundViews, scriptTip, songReason, stepLike, viewsTrend, waiting, waitStep, type CreatorReport, type FilmCard, type ReportNumbers } from "@/lib/report";

/** TEST PAGE, linked from nowhere: the new report. It needs the code from the link. The report visitors see is still /picks. */
export const Route = createFileRoute("/report")({
  // A handle or code made of digits arrives as a number.
  validateSearch: ({ h, n, c, code, me }: { h?: unknown; n?: unknown; c?: unknown; code?: unknown; me?: unknown }): { h?: string; n?: AppNiche; c?: string; code?: string; me?: string } => ({
    ...(typeof h === "string" || typeof h === "number" ? { h: String(h).slice(0, 120) } : {}),
    ...(isAppNiche(n) ? { n } : {}),
    ...((typeof c === "string" && c) || typeof c === "number" ? { c: String(c).slice(0, 100) } : {}),
    ...(typeof code === "string" || typeof code === "number" ? { code: String(code).slice(0, 40) } : {}),
    ...(typeof me === "string" || typeof me === "number" ? { me: String(me).slice(0, 40) } : {}),
  }),
  head: () => ({ meta: [{ title: "Your report · Riyaz.ai" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ReportPage,
});

type Me = Extract<HandleResult, { ok: true }>;
const PROBLEM: Record<string, string> = {
  code: "This test page needs the full link with its code.",
  full: "That's all the new accounts we can read today. Accounts you already opened still work.",
  few_reels: "This account needs at least 6 Reels that are more than 2 days old.",
  cant_read: "We can't read this account. It may be private, or spelled differently.",
  no_reels: "We couldn't find any Reels on this account.",
  bad_handle: "That doesn't look like an Instagram handle. Try it without spaces.",
  daily_limit: "You can look up 3 accounts a day. Accounts you already opened still work.",
  limit: "Today's free AI is used up. It starts again at 1:30 PM.",
  none_good: "None of the ideas were good enough to show, so we left them out.",
  busy: "The AI is busy right now.",
  error: "We couldn't reach the server just now.",
};
const problem = (r: string | undefined) => PROBLEM[r ?? ""] ?? PROBLEM["error"]!;

function ReportPage() {
  const hydrated = useHydrated();
  const { h, n, c, code: given, me: device } = Route.useSearch();
  const kept = useLocal(reportCodeStore);
  useEffect(() => { if (given) reportCodeStore.set(given); }, [given]);
  // Our own laptop and phone: opened once with the private link, they have no daily limit.
  const [mine, setMine] = useState<boolean | null>(null);
  useEffect(() => { if (device) void markMyDevice(device).then(setMine); }, [device]);
  const code = given ?? kept ?? "";
  const handle = cleanHandle(h ?? "");
  const ready = hydrated && handleOk(handle);
  const q = useQuery({ ...handlePicksQuery(handle, n ?? null), enabled: ready && !!code });
  // Both start at once: the Reels are already being watched while the profile is still loading.
  const report = useQuery({ ...creatorReportQuery(handle, code), enabled: ready && !!code }).data;
  const slow = stillReading(q.data);
  // The numbers are ready a few seconds before the profile with its picks. Nothing that needs the profile shows while the ideas are being made.
  const me = q.data?.ok && !slow ? q.data : !q.data && waiting(report) && report?.ok && report.numbers ? ({ ok: true, handle, picks: [] } as unknown as Me) : null;
  return (
    <>
      <TopBar title="Your report" />
      <main className="space-y-3.5 px-4 pb-10 pt-1">
        {mine !== null && <p role="status" className={`${CARD} text-[15.5px] font-semibold`}>{mine ? "This browser is set up. You can test as many accounts as you like on it." : "We couldn't set up this browser. Please open the full link again."}</p>}
        {!hydrated ? null : !code ? (
          <p className={`${CARD} text-[15.5px]`}>{PROBLEM["code"]}</p>
        ) : !ready ? (
          <Ask note={handle ? PROBLEM["bad_handle"] : undefined} />
        ) : me ? (
          <Full key={handle} me={me} code={code} names={namesFrom(c)} n={n} />
        ) : !q.data || slow || q.data.ok ? (
          <Waiting title={`Reading @${handle}`}>{slow ? "This account takes a little longer to read, about a minute. Keep this page open." : "Looking at the public page and Reels. A few seconds."}</Waiting>
        ) : (
          <Ask note={problem(q.data.reason)} />
        )}
      </main>
    </>
  );
}

function Waiting({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center" role="status">
      <Loader2 className="size-9 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden />
      <div>
        <h1 className="text-[22px] font-extrabold tracking-tight">{title}</h1>
        <p className="mx-auto mt-1 max-w-[300px] text-balance text-[15px] text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

function Ask({ note }: { note?: string | undefined }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  return (
    <form
      noValidate
      className="space-y-3 pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        const h = cleanHandle(text);
        if (h) void navigate({ to: "/report", search: { h } });
      }}
    >
      <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Which account?</h1>
      {note && <p role="status" className="text-[15.5px] font-semibold text-crowded">{note}</p>}
      <label className="flex items-center rounded-xl border border-foreground/50 bg-card pl-3.5 focus-within:border-foreground">
        <span className="sr-only">Instagram handle</span>
        <span aria-hidden className="text-[17px] font-bold text-muted-foreground">@</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="instagram_handle" maxLength={100} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" className="min-h-12 w-full min-w-0 bg-transparent px-2 text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground" />
      </label>
      <button type="submit" className="min-h-13 w-full rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Show the report</button>
    </form>
  );
}

function Full({ me, code, names, n }: { me: Me; code: string; names: string[]; n: AppNiche | undefined }) {
  const profile = useProfile();
  const client = useQueryClient();
  const options = creatorReportQuery(me.handle, code);
  const q = useQuery(options);
  const [retrying, setRetrying] = useState(false);
  const again = async () => {
    setRetrying(true);
    client.setQueryData<CreatorReport>(options.queryKey, await askReportAgain(me.handle, code));
    setRetrying(false);
  };
  const r = q.data;
  const about = me.niche ?? me.seems ?? null;
  if (!r || (r.ok && !r.numbers))
    return (
      <div className="pt-1">
        <h1 className="mb-1 text-[22px] font-extrabold tracking-tight">Getting to know @{me.handle}</h1>
        <WaitBar step={0} className="mb-4" />
        <ReportLoader me={me} code={code} early={r?.state === "reading" ? r.early : undefined} className="h-[calc(100dvh-19rem)] max-h-[560px] min-h-[380px]" />
      </div>
    );
  if (!r.ok)
    return (
      <>
        <Ask note={problem(r.reason)} />
        {["busy", "error", "limit"].includes(r.reason) && <Again onClick={again} busy={retrying} />}
      </>
    );
  const numbers = r.numbers!, cards = r.state === "reading" ? undefined : r.cards, busy = r.state === "reading" || r.state === "thinking";
  return (
    <>
      <Numbers handle={me.handle} n={numbers} step={busy ? waitStep(r) : null} />
      <section id="film" aria-labelledby="film-h" className="scroll-mt-16 pt-3">
        <h2 id="film-h" className="text-[26px] font-extrabold leading-tight tracking-tight">{cards?.length === 1 ? "Film this Reel next" : `Film these ${cards?.length || 3} Reels next`}</h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">Start from what already worked for you.</p>
        {cards?.length ? (
          <div className="mt-3.5 divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {cards.map((c, i) => <Film key={c.kind} c={c} at={i + 1} usual={numbers.usual} about={about} />)}
          </div>
        ) : r.state === "reading" ? (
          <ReportLoader me={me} code={code} early={r.early} className="mt-3.5 h-[420px]" />
        ) : r.state === "thinking" ? (
          <ThinkingCard handle={me.handle} code={code} numbers={numbers} />
        ) : (
          <div className={`mt-3.5 ${CARD}`}>
            <p className="text-[15px]">{problem(r.reason)}</p>
            {r.reason !== "none_good" && <Again onClick={again} busy={retrying} />}
          </div>
        )}
      </section>

      {/* Other creators come after the ideas: until then there is nothing here to wander off to. */}
      {!busy && me.niche && me.picks.length > 0 && (
        <section className="pt-3">
          <h2 className="text-[19px] font-extrabold tracking-tight">{nicheLabel(me.niche)} Reels that did very well</h2>
          <p className="mt-0.5 text-[14.5px] text-muted-foreground">From other creators. Open one to see why it worked.</p>
          <details className="[&_summary::-webkit-details-marker]:hidden">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[14px] font-semibold text-muted-foreground underline underline-offset-4">Not {nicheLabel(me.niche)}?</summary>
            <div className="flex flex-wrap gap-2 pb-2">
              {APP_NICHES.filter((x) => x.id !== me.niche).map((x) => (
                <Link key={x.id} to="/report" search={{ h: me.handle, n: x.id }} resetScroll={false} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-card px-4 text-[14px] font-semibold active:scale-[0.98]">{x.label}</Link>
              ))}
            </div>
          </details>
          <div className="space-y-2.5">{me.picks.slice(0, 3).map((p) => <PickCard key={p.video_id} r={p} from="handle" />)}</div>
          <Link to={discoverPath(me.niche, Boolean(profile?.genre))} className="mt-2.5 flex min-h-12 items-center justify-center rounded-xl border border-foreground/40 bg-card text-[15px] font-bold active:scale-[0.99]">See all {nicheLabel(me.niche)} Reels</Link>
        </section>
      )}

      {busy ? null : names.length ? <CreatorIdeas r={me} names={names} n={n} page="/report" /> : <AskCreators handle={me.handle} names={names} about={about} n={n} page="/report" onDone={() => {}} />}

      <p className="text-[13px] leading-relaxed text-muted-foreground">From the last {numbers.total} Reels that are at least 2 days old. This is a clue, not a promise of views.</p>
      {!busy && <Link to="/report" className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">Try another account</Link>}
    </>
  );
}

function Again({ onClick, busy }: { onClick: () => void; busy: boolean }) {
  return <button type="button" onClick={onClick} disabled={busy} className="mt-1 min-h-11 text-[15px] font-semibold underline underline-offset-4">{busy ? "Trying again…" : "Try again"}</button>;
}

function Numbers({ handle, n, step }: { handle: string; n: ReportNumbers; step: 0 | 1 | 2 | null }) {
  const rows = (list: ReportNumbers["best"]) => list.map((x) => ({ ...x, name: reelName(x), link: step === null ? x.link : null }));
  const l = n.lately, trend = l && viewsTrend(l);
  return (
    <section aria-labelledby="report-h" className="space-y-3.5">
      <div>
        <p className="text-[14px] text-muted-foreground">@{handle}</p>
        <h1 id="report-h" className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">{reportHeadline(n)}</h1>
        {step !== null && <WaitBar step={step} className="mt-2.5" />}
        <a href="#film" className="mt-1 inline-flex min-h-11 items-center text-[15px] font-bold text-pink-strong underline underline-offset-4">{step === null ? "See the Reels to film next" : "See what we're watching"}</a>
      </div>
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

function Film({ c, at, usual, about }: { c: FilmCard; at: number; usual: number; about: string | null }) {
  const navigate = useNavigate();
  const [i, setI] = useState(0);
  const x = c.ideas[i % c.ideas.length];
  if (!x) return null;
  return (
    <article className="pb-1.5 pt-4">
      <p className="text-[13.5px] font-bold text-pink-strong">{at}. {cardTag(c)}</p>
      <div aria-live="polite">
        <h3 className="mt-1 text-[18px] font-extrabold leading-snug tracking-tight">“{x.line}”</h3>
        <p className="mt-1.5 text-[14.5px] leading-snug text-muted-foreground">{cardReason(c, x, usual)}</p>
      </div>
      <div className="mt-2.5 flex items-center gap-4">
        <button type="button" onClick={() => void navigate({ to: "/script/new", search: startScriptWith(scriptTip(x), about ?? "general") })} className="min-h-11 rounded-xl bg-pink-strong px-4 text-[15px] font-bold text-primary-foreground active:scale-[0.99]">Write my script</button>
        {c.ideas.length > 1 && <button type="button" onClick={() => setI((k) => k + 1)} className="min-h-11 text-[15px] font-semibold underline underline-offset-4">Another idea</button>}
      </div>
      <details className="group [&_summary::-webkit-details-marker]:hidden">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14.5px] font-semibold text-muted-foreground">How to film it <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden /></summary>
        <ol className="list-decimal space-y-1 pl-5 text-[14.5px] leading-snug">{x.film.map((s, k) => {
          const like = stepLike(x, k + 1);
          return <li key={k}>{s}{like && <a href={like.link} target="_blank" rel="noreferrer" className="block py-1 font-semibold text-pink-strong underline underline-offset-4">{like.text}</a>}</li>;
        })}</ol>
        {x.song && <p className="mt-2 text-[14.5px] leading-snug"><b>Why this song:</b> {songReason(x.song)}</p>}
        {x.source && <p className="mt-2 text-[14.5px] leading-snug"><b>The fact:</b> “{x.source.quote}” <a href={x.source.link} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">Wikipedia: {x.source.title}</a></p>}
        <div className="h-2" />
      </details>
    </article>
  );
}
