import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, ExternalLink, Loader2 } from "lucide-react";
import { Cover } from "@/components/reel/Cover";
import { AskCreators, CARD } from "@/components/explore/FirstLook";
import { fmtCount } from "@/lib/format";
import { HIT, RIVAL_STEPS, rivalCoversQuery, rivalProblem, rivalReelLine, rivalsQuery, rivalSize, rivalsRunning, rivalStep, toggleRival, type Rival } from "@/lib/rivals";

/** Their closest competitors, without asking for a name: they tick up to 3, then get the ideas behind those creators' best Reels. */
export function Competitors({ handle, code }: { handle: string; code: string }) {
  const navigate = useNavigate();
  const q = useQuery(rivalsQuery(handle, code));
  const job = q.data;
  const running = !job || rivalsRunning(job);
  const picks = job?.ok ? job.picks : [];
  const covers = useQuery({ ...rivalCoversQuery(job?.ok ? job.id : 0, code, handle), enabled: Boolean(job?.ok && !running && picks.length) }).data;
  const [chosen, setChosen] = useState<string[]>([]);
  const [naming, setNaming] = useState(false);
  const step = job?.ok ? rivalStep(job.state) : 0;
  const problem = !job || running ? null : !job.ok ? job.reason : picks.length ? null : (job.reason ?? "none");

  return (
    <>
      <div>
        <p className="text-[14px] text-muted-foreground">@{handle}</p>
        <h1 className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">{picks.length ? "Creators close to you" : running ? "Finding creators close to you" : "No close creators yet"}</h1>
        {job?.ok && job.kind && <p className="mt-1.5 text-[15px] text-muted-foreground">Your kind of Reels: {job.kind}</p>}
      </div>

      {picks.length > 0 && (
        <section aria-label="Creators close to you">
          <p className="text-[15.5px] leading-snug">Tick up to 3 who feel right. We'll watch their best Reels and give you the ideas behind them.</p>
          <ul className="mt-3 space-y-2.5">
            {picks.map((p) => (
              <RivalCard key={p.handle} p={p} cover={covers?.[p.handle]} on={chosen.includes(p.handle)} full={chosen.length >= 3} onToggle={() => setChosen((c) => toggleRival(c, p.handle))} />
            ))}
          </ul>
        </section>
      )}

      {running && (
        <section className={CARD} role="status">
          {picks.length > 0 && <h2 className="mb-3 text-[17px] font-extrabold tracking-tight">Looking for more</h2>}
          <ul className="space-y-2.5 text-[15px]">
            {RIVAL_STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-2.5 ${i <= step ? "font-semibold" : "text-muted-foreground"}`}>
                {i < step ? <Check className="size-5 shrink-0 text-pink-strong" aria-hidden /> : i === step ? <Loader2 className="size-5 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> : <span className="size-5 shrink-0 rounded-full border-2 border-border" aria-hidden />}
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[13.5px] text-muted-foreground">Usually under a minute. Keep this page open.</p>
        </section>
      )}

      {!running && picks.length > 0 && job?.ok && job.reason === "busy" && <p role="status" className="text-[14px] leading-snug text-muted-foreground">These are creators we already know. We've reached this hour's limit for finding new ones, so try again in an hour for more.</p>}

      {problem && (
        <div className={CARD}>
          <p role="status" className="text-[15.5px] font-semibold leading-snug">{rivalProblem(problem)}</p>
          {(problem === "error" || problem === "busy") && <button type="button" onClick={() => void q.refetch()} disabled={q.isFetching} className="min-h-11 text-[14.5px] font-semibold underline underline-offset-4">Try again</button>}
        </div>
      )}

      {picks.length > 0 && !naming && (
        <>
          <button
            type="button"
            disabled={!chosen.length}
            onClick={() => void navigate({ to: "/report", search: { h: handle, c: chosen.join(","), flow: 2 } })}
            className="min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99] disabled:opacity-50"
          >
            {chosen.length ? `Get ideas from ${chosen.length === 1 ? `@${chosen[0]}` : `these ${chosen.length}`}` : "Tick a creator first"}
          </button>
          <button type="button" onClick={() => setNaming(true)} className="min-h-11 text-[14.5px] font-semibold underline underline-offset-4">None of these? Name a creator yourself</button>
        </>
      )}
      {(naming || (problem && problem !== "code" && problem !== "bad_handle" && problem !== "cant_read")) && <AskCreators handle={handle} names={[]} about={null} page="/report" flow={2} onDone={() => setNaming(false)} />}
      <Link to="/report" search={{ flow: 3 }} className="flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">Try another account</Link>
    </>
  );
}

export function RivalCard({ p, cover, on, full, onToggle }: { p: Rival; cover: string | null | undefined; on: boolean; full: boolean; onToggle: () => void }) {
  const reel = p.top[0];
  return (
    <li className={`rounded-2xl bg-card p-3 ${on ? "border-2 border-foreground" : "border border-border"}`}>
      <button type="button" role="checkbox" aria-checked={on} disabled={full && !on} onClick={onToggle} className="flex w-full items-center gap-3.5 text-left disabled:opacity-50">
        <span className="block aspect-[9/16] w-[72px] shrink-0 overflow-hidden rounded-xl bg-secondary"><Cover key={cover ?? ""} src={cover} alt="" /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[16px] font-bold">@{p.handle}</span>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground tabular-nums">{rivalSize(p)}</span>
          {p.why && <span className="mt-1 block text-[13px] leading-snug">{p.close ? "" : "Partly like you: "}{p.why}</span>}
          {reel && <span className="mt-2 block text-[17px] font-extrabold leading-tight tabular-nums">{fmtCount(reel.views)} views</span>}
          {reel && <span className={`block text-[13px] font-semibold tabular-nums ${reel.times >= HIT ? "text-pink-strong" : "text-muted-foreground"}`}>{rivalReelLine(reel)}</span>}
        </span>
        <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${on ? "border-foreground bg-foreground text-background" : "border-foreground/40"}`}>{on && <Check className="size-4" />}</span>
      </button>
      {reel && (
        <a href={reel.link} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-semibold underline underline-offset-4">
          Watch this Reel <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
    </li>
  );
}
