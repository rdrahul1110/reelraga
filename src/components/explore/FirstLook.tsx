import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, ExternalLink, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Cover } from "@/components/reel/Cover";
import { IdeaCard } from "@/components/explore/IdeaCard";
import { NamedCards } from "@/components/explore/NotStudiedYet";
import { APP_NICHES, cleanHandle, handleOk, isAppNiche, namedPicksQuery, type HandleResult } from "@/lib/explore";
import { keptLookStore, lookThemQuery, scriptSearch, startScriptWith, useLookMe, type LookMe, type LookReport, type LookThem, type ReportReel } from "@/lib/firstLook";
import { fmtCount, fmtReach } from "@/lib/format";
import { logEvent, type AppNiche } from "@/lib/landing";
import { useLocal } from "@/lib/local";

type Me = Extract<HandleResult, { ok: true }>;
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const CARD = "rounded-2xl border border-border bg-card p-4";

/** Someone whose Reels we don't study yet: about them first, then the creators they like, then their next Reel. Each part shows as soon as it is ready. */
export function FirstLook({ r, names }: { r: Me; names: string[] }) {
  const about = r.seems ?? null;
  const [editing, setEditing] = useState(false);
  const me = useLookMe(r.handle);
  const asking = !names.length || editing;
  return (
    <>
      {me.data?.ok && me.data.report ? (
        <Report handle={r.handle} report={me.data.report} about={about} busy={me.busy} onRetry={() => void me.refetch()} />
      ) : (
        <YourBest r={r} look={me.data} trying={me.isFetching} onRetry={() => void me.refetch()} />
      )}
      {asking ? <AskCreators handle={r.handle} names={names} about={about} onDone={() => setEditing(false)} /> : <Compared r={r} names={names} about={about} me={me.data} onChange={() => setEditing(true)} />}
      <section>
        <h2 className="text-[16px] font-bold">Or explore a kind of Reel we already study</h2>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {APP_NICHES.map((x) => (
            <Link key={x.id} to="/picks" search={{ h: r.handle, n: x.id }} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-card px-4 text-[14px] font-semibold active:scale-[0.98]">
              {x.label}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

/** The same question for creators whose kind of Reels we do study: name someone you admire, get the ideas behind their best Reels. "n" keeps a kind they picked themselves, "code" and "flow" belong to the test page. */
export function CreatorIdeas({ r, names, n, page, code = "", flow, onChange }: { r: Me; names: string[]; n?: AppNiche | undefined; page?: "/picks" | "/report"; code?: string; flow?: 2 | undefined; /** They ticked these creators in the report: "change" goes back to that list. */ onChange?: () => void }) {
  const [editing, setEditing] = useState(false);
  const me = useLookMe(r.handle, code);
  return !names.length || editing ? (
    <AskCreators handle={r.handle} names={names} about={r.niche ?? r.seems ?? null} n={n} {...(page ? { page } : {})} flow={flow} onDone={() => setEditing(false)} />
  ) : (
    <Compared r={r} names={names} about={r.niche ?? r.seems ?? null} me={me.data} code={code} ticked={Boolean(onChange)} onChange={onChange ?? (() => setEditing(true))} />
  );
}

/**
 * The same answer for creators whose kind of Reels we do study: it sits above their picks. "children" is what they see meanwhile.
 * It takes a minute or two, so it may arrive when they are already further down: what they are reading must not jump.
 */
export function OwnReels({ r, children }: { r: Me; children: ReactNode }) {
  const me = useLookMe(r.handle);
  const report = me.data?.ok ? me.data.report : null;
  const box = useRef<HTMLDivElement>(null);
  const height = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const before = height.current, now = el.offsetHeight;
    height.current = now;
    if (!report || !before || el.getBoundingClientRect().top + before > 80) return;
    if (!CSS.supports("overflow-anchor", "none")) window.scrollBy(0, now - before); // Safari doesn't keep the place by itself
    toast("Your own Reels are ready", { action: { label: "See", onClick: () => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }) } });
  }, [report]);
  return (
    <div ref={box} className="scroll-mt-16">
      {report ? (
        <Report handle={r.handle} report={report} about={r.niche} busy={me.busy} onRetry={() => void me.refetch()} />
      ) : (
        <>
          {children}
          {me.isFetching ? (
            <p role="status" className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-border bg-card p-4 text-[14.5px] leading-snug">
              <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden />
              <span><span className="block font-bold">Watching your own Reels</span><span className="text-muted-foreground">What your best ones do differently, and what to film next. One to two minutes. Look at your picks meanwhile.</span></span>
            </p>
          ) : me.data && !me.data.ok && me.data.reason === "few_reels" ? null : me.data && !me.data.ok && me.data.reason === "full" ? (
            <p role="status" className="mt-3.5 rounded-2xl border border-border bg-card p-4 text-[14.5px] leading-snug">
              <span className="block font-bold">We haven't watched your Reels yet</span>
              <span className="text-muted-foreground">We've reached today's limit for watching new accounts. Come back tomorrow for what your best Reels do differently. The Reels below are matched by topic only.</span>
            </p>
          ) : me.data?.ok ? (
            <p className={`mt-3.5 ${CARD} text-[15px] leading-snug`}>{me.data.different}</p>
          ) : me.data ? (
            <p className="mt-2 text-[14.5px] text-muted-foreground">
              We couldn't watch your Reels this time.{" "}
              <button type="button" onClick={() => void me.refetch()} className="min-h-11 font-semibold text-foreground underline underline-offset-4">Try again</button>
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}

function YourBest({ r, look, trying, onRetry }: { r: Me; look: LookMe | undefined; trying: boolean; onRetry: () => void }) {
  const times = r.best && r.usual_views ? r.best.views / r.usual_views : 0;
  const stands = times >= 1.5;
  return (
    <section aria-labelledby="best-h">
      <p className="text-[14px] text-muted-foreground">@{r.handle}</p>
      <h1 id="best-h" className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">
        {stands ? `One of your Reels did ${fmtReach(times)} better` : r.usual_views != null ? `You usually get about ${fmtCount(r.usual_views)} views` : "We found your Reels"}
      </h1>
      {r.best && (
        <div className={`mt-3.5 ${CARD}`}>
          <div className="flex gap-4">
            {r.best.thumb && (
              <a href={r.best.link} target="_blank" rel="noreferrer" aria-label="Watch your best Reel on Instagram" className="block aspect-[9/16] w-[96px] shrink-0 overflow-hidden rounded-xl bg-secondary">
                <Cover src={r.best.thumb} alt="" eager />
              </a>
            )}
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-4">
              <Bar label={`This one, ${day(r.best.day)}`} value={fmtCount(r.best.views)} part={1} strong />
              {r.usual_views != null && <Bar label="Your usual" value={fmtCount(r.usual_views)} part={Math.min(1, r.usual_views / r.best.views)} />}
            </div>
          </div>
          <div className="mt-3.5 min-h-[44px]" aria-live="polite">
            {!look ? (
              <p className="flex items-center gap-2 text-[14.5px] text-muted-foreground">
                <Loader2 className="size-4 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> Watching your best Reels and a few usual ones, to see what is different. One to two minutes.
              </p>
            ) : look.ok && look.different ? (
              <p className="text-[16px] font-semibold leading-snug">{look.different}</p>
            ) : look.ok || look.reason === "few_reels" ? null : look.reason === "full" ? (
              <p className="text-[14.5px] text-muted-foreground">That's all the Reels we can watch today. You can still name creators below and see their best Reels.</p>
            ) : (
              <p className="text-[14.5px] text-muted-foreground">
                We couldn't watch your Reels this time.{" "}
                <button type="button" onClick={onRetry} disabled={trying} className="min-h-11 font-semibold text-foreground underline underline-offset-4">{trying ? "Trying again…" : "Try again"}</button>
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
const round = (n: number) => fmtCount(n >= 1000 ? Math.round(n / 100) * 100 : n >= 100 ? Math.round(n / 10) * 10 : n);
/** The answer to "what worked, and what should I film next?", with their own Reels as the proof. */
function Report({ handle, report: p, about, busy, onRetry }: { handle: string; report: LookReport; about: string | null; busy: boolean; onRetry: () => void }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useEffect(() => logEvent("look_report", { pattern: Boolean(p.headline), watched: p.watched, ...(p.half ? { half: true } : {}) }), [p]);
  const n = p.best.length, up = p.lately ? p.lately.now > p.lately.before : false;
  return (
    <section aria-labelledby="best-h" className="space-y-3.5">
      <div>
        <p className="text-[14px] text-muted-foreground">@{handle}</p>
        <h1 id="best-h" className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">{p.half ? `We watched ${p.watched} of your Reels` : p.headline || "No clear pattern in your Reels yet"}</h1>
        {p.half && (
          <p role="status" className="mt-2 flex items-center gap-2 text-[15px] text-muted-foreground">
            {busy ? (
              <><Loader2 className="size-4 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> Comparing your best and usual ones</>
            ) : (
              <span>We couldn't finish comparing them. <button type="button" onClick={onRetry} className="min-h-11 font-semibold text-foreground underline underline-offset-4">Try again</button></span>
            )}
          </p>
        )}
      </div>

      <div className={CARD}>
        <Rows title={n === 1 ? "Your best" : `Your best ${n}`} list={p.best} strong />
        <Rows title={p.usual_are ? `Your usual ones: ${p.usual_are}` : "Your usual ones"} list={p.usual} />
      </div>

      {p.lines && (
        <div className={CARD}>
          <h2 className="text-[19px] font-extrabold tracking-tight">Your first lines are different too</h2>
          <Quote label={`Your best: ${p.lines.best_way.charAt(0).toLowerCase()}${p.lines.best_way.slice(1)}`} text={p.lines.best} strong />
          <Quote label={`One of your usual ones: ${p.lines.usual_way.charAt(0).toLowerCase()}${p.lines.usual_way.slice(1)}`} text={p.lines.usual} />
          {p.lines.rewrite && (open ? (
            <div aria-live="polite"><Quote label="The same line, the way your best ones start" text={p.lines.rewrite} strong /></div>
          ) : (
            <button type="button" onClick={() => { setOpen(true); logEvent("look_rewrite", {}); }} className="mt-3.5 min-h-12 w-full rounded-xl border border-foreground/40 bg-card text-[15px] font-bold active:scale-[0.99]">See this line in your best style</button>
          ))}
        </div>
      )}

      {p.lately && (
        <div className={CARD}>
          <h2 className="text-[19px] font-extrabold tracking-tight">{up ? "You're going up lately" : "What changed lately"}</h2>
          <p className="mt-1.5 text-[15.5px] leading-relaxed">
            Your last {p.lately.n} Reels got about <b className="tabular-nums">{round(p.lately.now)}</b> views each. The ones before got about <b className="tabular-nums">{round(p.lately.before)}</b>.
            {p.headline && p.lately.did !== null && ` ${p.lately.did === 0 ? "None" : p.lately.did} of the last ${p.lately.n} did what your best ones do.`}
          </p>
        </div>
      )}

      {!p.half && <div className="rounded-2xl bg-pink-soft p-4">
        <h2 className="text-[19px] font-extrabold tracking-tight">Try this next</h2>
        <p className="mt-1.5 text-[16px] leading-relaxed">{p.next.do}</p>
        <button
          type="button"
          onClick={() => {
            logEvent("look_next", { about: about ?? "unknown" });
            void navigate({ to: "/script/new", search: startScriptWith(p.next.do, about ?? "general") });
          }}
          className="mt-3.5 min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99]"
        >
          Write this script
        </button>
      </div>}

      <p className="text-[13px] leading-relaxed text-muted-foreground">
        We watched {p.watched} of your last {p.total} Reels. This is a clue, not proof.{p.skipped > 0 && " We left out Reels about weight loss or products."}
      </p>
    </section>
  );
}
/** Without a link it's just a line: while a report is still being made, nobody should leave the page by accident. */
function RowLink({ link, children }: { link: string | null; children: ReactNode }) {
  const look = "flex min-h-11 items-center justify-between gap-3 py-1.5 text-[15px] leading-snug";
  return link ? <a href={link} target="_blank" rel="noreferrer" className={look}>{children}</a> : <div className={look}>{children}</div>;
}
export function Rows({ title, list, strong = false }: { title: string; list: (Omit<ReportReel, "link"> & { link: string | null })[]; strong?: boolean }) {
  return (
    <div className={strong ? "" : "mt-4 border-t border-border pt-4"}>
      <h2 className={`text-[14px] ${strong ? "font-bold text-pink-strong" : "text-muted-foreground"}`}>{title}</h2>
      <ul>
        {list.map((x) => (
          <li key={x.link ?? `${x.name}${x.views}`}>
            <RowLink link={x.link}>
              <span className={strong ? "font-semibold" : ""}>{x.name}</span>
              <span className={`shrink-0 tabular-nums ${strong ? "text-[17px] font-extrabold" : "font-semibold text-muted-foreground"}`}>{fmtCount(x.views)}</span>
            </RowLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
function Quote({ label, text, strong = false }: { label: string; text: string; strong?: boolean }) {
  return (
    <div className="mt-3.5">
      <p className="text-[13.5px] text-muted-foreground">{label}</p>
      <p className={`mt-1 border-l-[3px] pl-3 text-[16px] leading-snug ${strong ? "border-pink-strong font-semibold" : "border-border"}`}>“{text}”</p>
    </div>
  );
}
function Bar({ label, value, part, strong = false }: { label: string; value: string; part: number; strong?: boolean }) {
  return (
    <div>
      <p className="flex items-baseline justify-between gap-2 text-[13px] text-muted-foreground">
        <span className="truncate">{label}</span>
        <span className={`tabular-nums text-foreground ${strong ? "text-[20px] font-extrabold tracking-tight" : "text-[15px] font-bold"}`}>{value}</span>
      </p>
      <span className="mt-1 block h-2 overflow-hidden rounded-full bg-secondary">
        <span className={`block h-full rounded-full ${strong ? "bg-pink-strong" : "bg-muted-foreground"}`} style={{ width: `${Math.max(3, part * 100)}%` }} />
      </span>
    </div>
  );
}

/** "page" is where the answer opens: the report they are on. "flow" 2: the test page that shows only this part. */
export function AskCreators({ handle, names, about, n, page = "/picks", flow, onDone }: { handle: string; names: string[]; about: string | null; n?: AppNiche | undefined; page?: "/picks" | "/report"; flow?: 2 | undefined; onDone: () => void }) {
  const studied = isAppNiche(about); // then their picks are right below, so there is nothing to skip to
  const navigate = useNavigate();
  const [text, setText] = useState(names.length ? names : [""]);
  const [error, setError] = useState("");
  return (
    <form
      noValidate
      className={CARD}
      onSubmit={(e) => {
        e.preventDefault();
        const list = [...new Set(text.map(cleanHandle).filter(Boolean))];
        if (!list.length) return setError("Type one creator first");
        const bad = list.find((h) => !handleOk(h));
        if (bad) return setError(`"${bad.slice(0, 30)}" doesn't look like an Instagram handle`);
        if (list.includes(handle)) return setError("Name another creator, not your own account");
        logEvent("named_search", { count: list.length, about: about ?? "unknown" });
        onDone();
        void navigate({ to: page, search: { h: handle, ...(n ? { n } : {}), c: list.join(","), ...(flow ? { flow } : {}) }, resetScroll: false });
      }}
    >
      <h2 className="text-balance text-[19px] font-extrabold leading-tight tracking-tight">Whose Reels do you wish you had made?</h2>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">Name a creator who makes {studied ? `${about === "grwm" ? "GRWM" : about} Reels` : (about ?? "what you make")}. We watch their best Reels and give you the ideas behind them, to make your own.</p>
      <div className="mt-3.5 space-y-2">
        {text.map((v, i) => (
          <label key={i} className="flex items-center rounded-xl border border-foreground/50 bg-card pl-3.5 focus-within:border-foreground">
            <span className="sr-only">Creator {i + 1}</span>
            <span aria-hidden className="text-[17px] font-bold text-muted-foreground">@</span>
            <input
              value={v}
              autoFocus={i > 0 && i === text.length - 1 && !v}
              onChange={(e) => {
                const next = e.target.value;
                setText((t) => t.map((x, j) => (j === i ? next : x)));
                setError("");
              }}
              placeholder={i ? "one more creator" : "a creator you love"}
              maxLength={100}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              className="min-h-12 w-full min-w-0 bg-transparent px-2 text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground"
            />
          </label>
        ))}
      </div>
      {text.length < 3 && (
        <button type="button" onClick={() => setText((t) => [...t, ""])} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold">
          <Plus className="size-4" aria-hidden /> Add another. Three gives a better answer
        </button>
      )}
      <p aria-live="polite" className="min-h-5 text-[13px] font-semibold text-crowded">{error}</p>
      <button type="submit" className="mt-1 min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Get ideas from their Reels</button>
      {!studied && <Link to="/script/new" search={scriptSearch(about)} className="mt-2 flex min-h-11 items-center justify-center text-[14.5px] font-semibold underline underline-offset-4">Skip, write a script from my own thought</Link>}
    </form>
  );
}

function Compared({ r, names, about, me, code = "", ticked = false, onChange }: { r: Me; names: string[]; about: string | null; me: LookMe | undefined; code?: string; ticked?: boolean; onChange: () => void }) {
  // The creators' lists come first (a few seconds), then their best Reels are watched.
  const found = useQuery(namedPicksQuery(names, about));
  const ready = found.data?.ok === true && found.data.picks.length > 0;
  const q = useQuery({ ...lookThemQuery(r.handle, names, about, code), enabled: ready });
  const look = q.data;
  const [tries, setTries] = useState(0);
  useEffect(() => { if (q.dataUpdatedAt) setTries((n) => n + 1); }, [q.dataUpdatedAt]);
  useEffect(() => {
    if (look) logEvent("look_shown", { ok: look.ok, gap: look.ok ? (look.gap?.do ?? look.same?.do ?? "none") : look.reason, about: about ?? "unknown" });
  }, [look, about]);
  const covers = new Map(found.data?.ok ? found.data.picks.map((p) => [p.link, p.thumb]) : []);

  // Nobody could be read, or the free look-ups for today are used up: the simpler version, never a dead end.
  if (found.data && !ready) return <NamedCards about={about} names={names} onChange={onChange} />;
  if (look && !look.ok)
    return (
      <>
        {code && <p role="status" className={`${CARD} text-[14.5px] font-semibold`}>Test page: no ideas this time ({look.reason === "full" ? "the test key is busy or used up for today" : look.reason.replace(/_/g, " ")}). Visitors would see only the Reels below.</p>}
        <NamedCards about={about} names={names} onChange={onChange} />
      </>
    );
  if (!look?.ok)
    return (
      <section className={CARD} role="status">
        <h2 className="text-[19px] font-extrabold tracking-tight">{ticked ? "Finding ideas in" : "Comparing you with"} {names.length === 1 ? `@${names[0]}` : `${names.length} creators`}{ticked && (names.length === 1 ? "'s Reels" : "' Reels")}</h2>
        <ul className="mt-3 space-y-2.5 text-[15px]">
          <Step done={ready} now={!ready}>Finding their best Reels</Step>
          <Step done={ready && !!me} now={ready && !me}>Watching your Reels</Step>
          <Step done={false} now={ready && !!me}>Watching theirs and finding the ideas</Step>
        </ul>
        <p className="mt-3 text-[13.5px] text-muted-foreground">{ticked ? "Usually one to two minutes. Your ideas above stay here." : "Usually 20 to 60 seconds."}</p>
      </section>
    );
  return <Result look={look} r={r} names={names} about={about} me={me} covers={covers} writing={!look.ideas?.length && tries < 3} onChange={onChange} />;
}
function Step({ done, now, children }: { done: boolean; now: boolean; children: string }) {
  return (
    <li className={`flex items-center gap-2.5 ${done || now ? "font-semibold" : "text-muted-foreground"}`}>
      {done ? <Check className="size-5 shrink-0 text-pink-strong" aria-hidden /> : now ? <Loader2 className="size-5 shrink-0 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden /> : <span className="size-5 shrink-0 rounded-full border-2 border-border" aria-hidden />}
      {children}
    </li>
  );
}

function Result({ look, r, names, about, me, covers, writing, onChange }: { look: Extract<LookThem, { ok: true }>; r: Me; names: string[]; about: string | null; me: LookMe | undefined; covers: Map<string, string | null>; writing: boolean; onChange: () => void }) {
  const navigate = useNavigate();
  const mine = useLocal(keptLookStore);
  const isKept = mine?.handle === r.handle && mine.names === names.join(",");
  const main = look.gap ?? look.same;
  const ideas = look.ideas ?? [];
  const others = look.creators.filter((c) => !ideas.some((x) => x.link === c.link)); // watched, but no idea came out of it
  return (
    <>
      {main && (
        <section className={CARD}>
          <p className="text-[14px] text-muted-foreground">{look.gap ? "Try this in your next Reel" : "You already do what they do. Keep doing it"}</p>
          <h2 className="mt-0.5 text-balance text-[24px] font-extrabold leading-tight tracking-tight">{main.do}</h2>
          <div className="mt-4 space-y-3">
            <Share label={look.creators.length === 1 ? "Their best Reel" : "Their best Reels"} of={main.theirs} strong />
            <Share label="Your Reels we watched" of={main.yours} />
          </div>
          {look.shared && (
            <p className="mt-4 rounded-xl bg-pink-soft p-3.5 text-[14.5px] leading-snug">
              <span className="font-bold">Already working for you:</span> {look.shared.do.charAt(0).toLowerCase() + look.shared.do.slice(1)}. Your best Reel did it, and so did {look.shared.theirs[0]} of theirs.
            </p>
          )}
        </section>
      )}
      <section>
        <h2 className="text-[19px] font-extrabold tracking-tight">{ideas.length === 1 ? "The idea in their best Reel" : "Ideas from their best Reels"}</h2>
        <p className="mt-0.5 text-[14px] leading-snug text-muted-foreground">
          {ideas.length
            ? `Take the idea, not the Reel. Answer the question and it becomes yours.${me?.ok && me.report?.headline ? ` ${me.report.headline}, so try it that way.` : ""}`
            : writing ? "Finding them now…" : "We couldn't find them just now. Start from your own thought instead."}
        </p>
        {!ideas.length && !writing && <Link to="/script/new" search={scriptSearch(about)} className="mt-3 flex min-h-13 items-center justify-center rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Write my script</Link>}
        <ul className="mt-3 space-y-3">
          {ideas.map((x) => (
            <IdeaCard key={x.id} idea={{ id: x.id, idea: x.idea, yours: x.yours, handle: x.handle, link: x.link, about: about ?? undefined }} cover={covers.get(x.link)} views={x.views} times={look.creators.find((c) => c.link === x.link)?.times} from="compare" />
          ))}
        </ul>
        {ideas.length > 0 && <button
          type="button"
          aria-pressed={isKept}
          onClick={() => {
            if (isKept) return;
            keptLookStore.set({ handle: r.handle, names: names.join(","), me: me ?? null, them: look, at: new Date().toISOString() });
            logEvent("look_keep", { about: about ?? "unknown" });
            toast("Kept on this phone. You'll find it on the first page.");
          }}
          className="mt-3 min-h-12 w-full rounded-xl border border-foreground/40 bg-card text-[15px] font-bold active:scale-[0.99]"
        >
          {isKept ? "Kept on this phone" : "Keep my results"}
        </button>}
      </section>
      <section>
        {others.length > 0 && <h2 className="text-[19px] font-extrabold tracking-tight">{ideas.length ? "We also watched" : "What we watched"}</h2>}
        <ul className={others.length ? "mt-3 space-y-2.5" : ""}>
          {others.map((c) => (
            <li key={c.link}>
              <a href={c.link} target="_blank" rel="noreferrer" onClick={() => logEvent("named_open", { handle: c.handle })} className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3 active:scale-[0.99]">
                <span className="block aspect-[9/16] w-[72px] shrink-0 overflow-hidden rounded-xl bg-secondary">
                  <Cover src={covers.get(c.link)} alt="" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-bold leading-snug">Starts with {c.starts.replace(/\.$/, "")}</span>
                  <span className="mt-1 block truncate text-[13px] text-muted-foreground tabular-nums">@{c.handle}, {fmtCount(c.views)} views</span>
                  <span className="block text-[13px] font-semibold text-pink-strong tabular-nums">{fmtReach(c.times)} their usual</span>
                </span>
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-label="Watch on Instagram" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2.5 text-[13px] leading-relaxed text-muted-foreground">These are a few Reels, so take it as something to try, not as proof.</p>
        <button type="button" onClick={onChange} className="min-h-11 text-[14.5px] font-semibold underline underline-offset-4">Change the creators</button>
      </section>
    </>
  );
}
function Share({ label, of, strong = false }: { label: string; of: [number, number]; strong?: boolean }) {
  return (
    <div>
      <p className="flex items-baseline justify-between text-[14px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-bold tabular-nums">{of[0]} of {of[1]}</span>
      </p>
      <span className="mt-1.5 flex gap-1.5" aria-hidden>
        {Array.from({ length: of[1] }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < of[0] ? (strong ? "bg-pink-strong" : "bg-foreground") : "bg-secondary"}`} />
        ))}
      </span>
    </div>
  );
}
