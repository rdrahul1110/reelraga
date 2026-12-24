import { useEffect, useState } from "react";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { HandleForm } from "@/components/explore/HandleForm";
import { PickCard } from "@/components/explore/PickCard";
import { StepLine } from "@/components/explore/StepLine";
import { APP_NICHES, cleanHandle, enterNiche, handleOk, handlePicksQuery, isAppNiche, myHandleStore, rememberMe, nicheLabel, type HandleReason, type HandleResult } from "@/lib/explore";
import { fmtCount, fmtReach } from "@/lib/format";
import { discoverPath, logEvent, type AppNiche } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";

export const Route = createFileRoute("/picks")({
  // A handle made of digits arrives as a number.
  validateSearch: ({ h, n }: { h?: unknown; n?: unknown }): { h?: string; n?: AppNiche } => ({
    ...(typeof h === "string" ? { h: h.slice(0, 120) } : typeof h === "number" ? { h: String(h) } : {}),
    ...(isAppNiche(n) ? { n } : {}),
  }),
  head: () => ({ meta: [{ title: "Your 3 picks · Riyaz.ai" }, { name: "description", content: "Three Reels that fit you, from your Instagram handle." }] }),
  component: Picks,
});

const PROBLEMS: Record<HandleReason, { title: string; body: string }> = {
  cant_read: { title: "We can't read this account", body: "It may be a personal or private account, or spelled differently. Instagram only lets us read Creator and Business accounts." },
  no_reels: { title: "No Reels here yet", body: "We couldn't find any Reels on this account, so there's nothing to match with." },
  bad_handle: { title: "That handle doesn't look right", body: "Try it without spaces, just like it appears on Instagram." },
  busy: { title: "Lots of people are here right now", body: "We can only look up so many handles an hour. Try again a little later, or explore without it." },
  daily_limit: { title: "That's all the look-ups for today", body: "You can search again tomorrow. Everything else still works." },
  bad_request: { title: "Something went wrong", body: "Please try again." },
  error: { title: "Something went wrong", body: "We couldn't reach Instagram just now. Please try again." },
};

function Picks() {
  const hydrated = useHydrated();
  const { h, n } = Route.useSearch();
  const handle = cleanHandle(h ?? "");
  const ready = hydrated && handleOk(handle);
  const q = useQuery({ ...handlePicksQuery(handle, n ?? null), enabled: ready });
  const r = q.data;
  // Asked once per account: after "yes" the same handle goes straight to its picks.
  const mine = useLocal(myHandleStore)?.handle === handle;

  useEffect(() => {
    if (!r) return;
    logEvent("handle_result", r.ok ? { ok: true, niche: r.niche ?? "none", picks: r.picks.length, ...(r.seems ? { seems: r.seems } : {}) } : { ok: false, reason: r.reason });
  }, [r]);
  useEffect(() => {
    if (r?.ok && mine && r.niche) enterNiche(r.niche);
  }, [r, mine]);

  return (
    <>
      <TopBar title="Picked for you" />
      <main className="space-y-4 px-4 pb-10 pt-1">
        {hydrated && !ready ? (
          <Box title={handle ? PROBLEMS.bad_handle.title : "Whose Reels should we match?"} body={handle ? PROBLEMS.bad_handle.body : "Type your Instagram handle. No password needed."} />
        ) : !r ? (
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center" role="status">
            <Loader2 className="size-9 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden />
            <div>
              <h1 className="text-[22px] font-extrabold tracking-tight">Reading @{handle}</h1>
              <p className="mt-1 text-[15px] text-muted-foreground">Looking at the public page and Reels. A few seconds.</p>
            </div>
          </div>
        ) : !r.ok ? (
          <Box title={PROBLEMS[r.reason].title} body={PROBLEMS[r.reason].body} />
        ) : !mine ? (
          <IsThisYou key={r.handle} r={r} />
        ) : (
          <Found key={`${r.handle}-${r.niche}`} r={r} />
        )}
      </main>
    </>
  );
}

/** The account we found, before any numbers or picks: a typo must not turn into somebody else's results. */
function IsThisYou({ r }: { r: Extract<HandleResult, { ok: true }> }) {
  const [no, setNo] = useState(false);
  const [broken, setBroken] = useState(false);
  const pic = r.profile?.pic;
  if (no)
    return (
      <div className="space-y-4 pt-3">
        <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Which account is yours?</h1>
        <p className="text-[16px] text-muted-foreground">Type it just like it appears on Instagram.</p>
        <div className="rounded-2xl border border-border bg-card p-4">
          <HandleForm from="picks" button="Find it" />
        </div>
      </div>
    );
  return (
    <section className="flex min-h-[62vh] flex-col items-center justify-center text-center" aria-labelledby="you-h">
      <h1 id="you-h" className="text-[26px] font-extrabold tracking-tight">Is this your account?</h1>
      {pic && !broken ? (
        <img src={pic} alt="" onError={() => setBroken(true)} className="mt-6 size-28 rounded-full border border-border object-cover" />
      ) : (
        <span aria-hidden className="mt-6 grid size-28 place-items-center rounded-full bg-secondary text-[44px] font-extrabold uppercase text-muted-foreground">{(r.profile?.name || r.handle).charAt(0)}</span>
      )}
      <p className="mt-4 text-[19px] font-bold">@{r.handle}</p>
      {r.profile?.name && <p className="text-[15px] text-muted-foreground">{r.profile.name}</p>}
      {r.followers != null && <p className="mt-0.5 text-[15px] text-muted-foreground tabular-nums">{fmtCount(r.followers)} followers</p>}
      <div className="mt-7 grid w-full gap-2.5">
        <button type="button" onClick={() => { logEvent("handle_result", { confirm: "yes" }); rememberMe(r); }} className="min-h-13 rounded-xl bg-ig-gradient text-[16px] font-bold text-primary-foreground active:scale-[0.99]">Yes, that's me</button>
        <button type="button" onClick={() => { logEvent("handle_result", { confirm: "no" }); setNo(true); }} className="min-h-13 rounded-xl border border-foreground/40 bg-card text-[16px] font-bold active:scale-[0.99]">No, change it</button>
      </div>
    </section>
  );
}

function Box({ title, body }: { title: string; body: string }) {
  return (
    <div className="space-y-5 pt-3">
      <div>
        <h1 className="text-balance text-[26px] font-extrabold leading-tight tracking-tight">{title}</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-muted-foreground">{body}</p>
      </div>
      <ExploreInstead title="Explore without a handle" />
      <div className="rounded-2xl border border-border bg-card p-4">
        <HandleForm from="picks" button="Try this one" />
      </div>
    </div>
  );
}

function ExploreInstead({ title }: { title: string }) {
  const navigate = useNavigate();
  return (
    <section className="rounded-2xl bg-pink-soft p-5">
      <h2 className="text-[18px] font-extrabold tracking-tight">{title}</h2>
      <p className="mt-1 text-[14.5px] text-foreground/80">Pick what you make, like a few Reels, and we learn your taste.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {APP_NICHES.map((x) => (
          <button
            key={x.id}
            type="button"
            onClick={() => {
              logEvent("niche_tap", { niche: x.id, from: "picks" });
              enterNiche(x.id);
              void navigate({ to: "/explore" });
            }}
            className="min-h-11 rounded-full border border-foreground/40 bg-card px-4 text-[14px] font-semibold active:scale-[0.98]"
          >
            {x.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function Found({ r }: { r: Extract<HandleResult, { ok: true }> }) {
  const profile = useProfile();
  const [rated, setRated] = useState<string | null>(null);
  const best = r.usual_views && r.best_views && r.best_views >= r.usual_views * 1.3 ? r.best_views / r.usual_views : null;
  return (
    <>
      <StepLine at={0} className="pt-1" />
      <section>
        <p className="text-[14px] text-muted-foreground">@{r.handle}</p>
        <h1 className="mt-0.5 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">
          {r.usual_views != null ? `You usually get about ${fmtCount(r.usual_views)} views` : "We found your Reels"}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground tabular-nums">
          From your last {r.reels_read} {r.reels_read === 1 ? "Reel" : "Reels"}.{best ? ` Your best did ${fmtReach(best)} that.` : ""}
        </p>
      </section>
      {r.niche === null ? (
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-balance text-[19px] font-extrabold leading-tight tracking-tight">{r.seems ? `It looks like you make ${r.seems}` : "What do you make?"}</h2>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted-foreground">{r.seems ? "We don't study those Reels yet, only the ones below. Pick the closest and we'll find 3 that can still help you." : "We couldn't tell from your captions. Pick the closest and we'll find 3 Reels for you."}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {APP_NICHES.map((x) => (
              <Link key={x.id} to="/picks" search={{ h: r.handle, n: x.id }} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 px-4 text-[14px] font-semibold active:scale-[0.98]">
                {x.label}
              </Link>
            ))}
          </div>
          <Link to="/script/new" className="mt-3 inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">None of these. Write a script from my own thought</Link>
        </section>
      ) : r.picks.length === 0 ? (
        <ExploreInstead title="Nothing close enough yet" />
      ) : (
        <>
          <div>
            <h2 className="text-[19px] font-extrabold tracking-tight">{nicheLabel(r.niche)} Reels that fit you</h2>
            {/* People often sit between two niches (a singer with a guitar): let them correct us in one tap. */}
            <details className="group mt-0.5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[14px] font-semibold text-muted-foreground underline underline-offset-4">Not {nicheLabel(r.niche)}?</summary>
              <div className="flex flex-wrap gap-2 pb-2">
                {APP_NICHES.filter((x) => x.id !== r.niche).map((x) => (
                  <Link key={x.id} to="/picks" search={{ h: r.handle, n: x.id }} className="inline-flex min-h-11 items-center rounded-full border border-foreground/40 bg-card px-4 text-[14px] font-semibold active:scale-[0.98]">
                    {x.label}
                  </Link>
                ))}
              </div>
            </details>
          </div>
          <div className="space-y-2.5">
            {r.picks.map((p, i) => (
              <PickCard key={p.video_id} r={p} from="handle" main={i === 0} />
            ))}
          </div>
          <section className="rounded-2xl bg-secondary p-4" aria-live="polite">
            {rated ? (
              <p className="text-[15px] font-semibold">{rated === "yes" ? "Great. Open one and make your version." : "Thanks, that helps us match better. Try liking a few Reels instead."}</p>
            ) : (
              <>
                <p className="text-[15px] font-bold">Do these feel like your kind of Reels?</p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {(
                    [
                      ["yes", "Yes"],
                      ["some", "Some do"],
                      ["no", "Not really"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => {
                        setRated(v);
                        logEvent("picks_rating", { rating: v, niche: r.niche ?? "none" });
                      }}
                      className="min-h-11 rounded-xl border border-foreground/30 bg-card text-[14px] font-semibold active:scale-[0.98]"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
          <div className="grid gap-2.5">
            <Link to="/explore" className="flex min-h-13 items-center justify-center rounded-xl border border-foreground text-[15.5px] font-bold active:scale-[0.99]">
              Teach us your taste
            </Link>
            <Link to={discoverPath(r.niche, Boolean(profile?.genre))} className="flex min-h-11 items-center justify-center text-[14.5px] font-semibold underline underline-offset-4">
              See all {nicheLabel(r.niche)} Reels
            </Link>
          </div>
        </>
      )}
    </>
  );
}
