import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Ban, Check, ExternalLink, Shuffle, Sparkles, Users, X } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtCount, fmtPercent } from "@/lib/format";
import { myTrendGapQuery, type IgGapRow, type IgTrendGap } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/playbook")({
  head: () => ({ meta: [{ title: "This week's playbook — Riyaz.ai" }] }),
  component: Playbook,
});

function Playbook() {
  const q = useQuery(myTrendGapQuery);
  const g = q.data;
  return (
    <>
      <AppHeader back title="This week's playbook" />
      <main className="space-y-6 px-5 pb-28 pt-5">
        {q.isPending ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : !g?.ready ? (
          <section className="space-y-3 text-center">
            <p className="text-[18px] font-extrabold">Your playbook is being prepared</p>
            <p className="text-[14px] text-muted-foreground">We need to finish reading your Reels first. Check back in a little while.</p>
            <Link to="/connect/me" className={secondaryButton}>
              Back
            </Link>
          </section>
        ) : (
          <Sections g={g} />
        )}
      </main>
    </>
  );
}

function Sections({ g }: { g: IgTrendGap }) {
  const doMore = g.do_more ?? [];
  const stop = g.stop_doing ?? [];
  const diff = g.different ?? [];
  const match = g.matching ?? [];
  const skipped = g.skipped_for_you ?? [];
  return (
    <>
      <section>
        <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-primary-strong">
          <Users className="size-4" aria-hidden /> Creators like you vs you
        </p>
        <h1 className="mt-1 text-[24px] font-extrabold leading-tight">What breakout Reels do, and what you do</h1>
        <p className="mt-1.5 text-[14px] text-muted-foreground">
          {fmtCount(g.peer_breakouts)} breakout Reels by {g.peer_creators} guitar creators near your size, compared with your last {g.my_reels} Reels. Where your own
          Reels tell a different story, we go with yours.
        </p>
      </section>

      <Recipe g={g} />

      {doMore.length ? (
        <Group icon={Sparkles} title="Do more of this" note="Much more common in breakouts than in the same creators' normal Reels">
          {doMore.map((r) => (
            <GapCard key={`${r.field}-${r.value}`} r={r} />
          ))}
        </Group>
      ) : null}

      {stop.length ? (
        <Group icon={Ban} title="Stop doing this" note="Breakouts avoid it, and you do it often">
          {stop.map((r) => (
            <GapCard key={`${r.field}-${r.value}`} r={r} stop />
          ))}
        </Group>
      ) : null}

      {diff.length ? (
        <Group icon={Shuffle} title="You do it differently" note="Most breakouts do it another way. No clear effect yet: worth one experiment, not a rule">
          {diff.map((d) => (
            <li key={d.field} className="rounded-2xl border border-border bg-card p-3.5">
              <p className="text-[12px] font-bold text-muted-foreground">{d.label}</p>
              <div className="mt-1 grid grid-cols-2 gap-2 text-[14px]">
                <p>
                  <span className="block text-[11px] font-bold uppercase text-primary-strong">Breakouts</span>
                  <b>{d.peers_value}</b> <span className="tabular-nums text-muted-foreground">{fmtPercent(d.peers_pct)}</span>
                </p>
                <p>
                  <span className="block text-[11px] font-bold uppercase text-muted-foreground">You</span>
                  <b>{d.my_value}</b> <span className="tabular-nums text-muted-foreground">{fmtPercent(d.my_pct)}</span>
                </p>
              </div>
            </li>
          ))}
        </Group>
      ) : null}

      {match.length ? (
        <Group icon={Check} title="Already like the winners" note="Keep doing these">
          <li className="flex flex-wrap gap-1.5">
            {match.map((m) => (
              <span key={m.field} className="rounded-full bg-opportunity-soft px-2.5 py-1 text-[13px] font-bold text-opportunity-strong">
                {m.value}
              </span>
            ))}
          </li>
        </Group>
      ) : null}

      {skipped.length ? (
        <section className="rounded-2xl bg-secondary p-4">
          <p className="text-[13px] font-bold">Not for you, even though peers do it</p>
          <ul className="mt-1.5 space-y-1 text-[13px] text-muted-foreground">
            {skipped.map((s) => (
              <li key={`${s.label}-${s.value}`}>
                <b className="text-foreground">
                  {s.label}: {s.value.toLowerCase()}
                </b>{" "}
                ({fmtPercent(s.peers_pct)} of breakouts). Your Reels like this averaged {fmtCount(s.my_views_with)} views vs {fmtCount(s.my_views_without)} for the
                rest, so we'd skip it.
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Link to="/connect/me" className={igButton}>
        Back to my plan
      </Link>
    </>
  );
}

function Recipe({ g }: { g: IgTrendGap }) {
  const items = g.recipe?.items ?? [];
  if (items.length < 3) return null;
  return (
    <section className="rounded-2xl bg-ig-gradient p-4 text-primary-foreground">
      <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">The breakout recipe</p>
      <p className="mt-1 text-[17px] font-extrabold leading-snug">
        Your last Reel had {g.recipe?.my_last_hits} of {items.length}
      </p>
      <ul className="mt-3 space-y-1.5">
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2 text-[14px]">
            <span className={`grid size-5 shrink-0 place-items-center rounded-full ${i.in_my_last ? "bg-white text-ig-pink" : "bg-white/20"}`}>
              {i.in_my_last ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
            </span>
            <span className="font-semibold">{i.value}</span>
            <span className="ml-auto text-[12px] tabular-nums opacity-90">{fmtPercent(i.peers_pct)} of breakouts</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Group({ icon: Icon, title, note, children }: { icon: typeof Sparkles; title: string; note: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div>
        <p className="flex items-center gap-1.5 text-[16px] font-extrabold">
          <Icon className="size-4 text-primary-strong" aria-hidden /> {title}
        </p>
        <p className="text-[12px] text-muted-foreground">{note}</p>
      </div>
      <ul className="space-y-3">{children}</ul>
    </section>
  );
}

function Bar({ label, pct, strong }: { label: string; pct: number; strong?: boolean | undefined }) {
  return (
    <div className="grid grid-cols-[88px_1fr_40px] items-center gap-2 text-[12px]">
      <span className={strong ? "font-bold" : "text-muted-foreground"}>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-secondary">
        <span className={`block h-full rounded-full ${strong ? "bg-ig-gradient" : "bg-muted-foreground/50"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
      </span>
      <span className="text-right font-extrabold tabular-nums">{fmtPercent(pct)}</span>
    </div>
  );
}

function GapCard({ r, stop }: { r: IgGapRow; stop?: boolean }) {
  const trend = r.trend_pts ?? 0;
  return (
    <li className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold text-muted-foreground">{r.label}</p>
          <p className="text-[17px] font-extrabold leading-snug">{r.value}</p>
        </div>
        {Math.abs(trend) >= 10 ? (
          <span
            className={`flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${trend > 0 ? "bg-opportunity-soft text-opportunity-strong" : "bg-secondary text-muted-foreground"}`}
          >
            {trend > 0 ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {trend > 0 ? "Rising" : "Cooling"}
          </span>
        ) : null}
      </div>
      <div className="space-y-1.5">
        <Bar label="Breakouts" pct={r.peers_pct} strong={!stop} />
        <Bar label="Their normal" pct={r.normal_pct} />
        <Bar label="You" pct={r.my_pct} strong={stop} />
      </div>
      <p className="rounded-xl bg-ink px-3 py-2.5 text-[14px] font-semibold text-ink-foreground">
        {stop ? "Instead: " : "Fix: "}
        {r.fix}
      </p>
      {!stop && r.examples.length ? (
        <div className="flex gap-2">
          {r.examples.map((e) => (
            <a
              key={e.permalink ?? e.handle}
              href={e.permalink ?? undefined}
              target="_blank"
              rel="noreferrer"
              className="relative h-28 w-20 overflow-hidden rounded-xl bg-secondary"
            >
              {e.thumb ? <img src={e.thumb} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : null}
              <span className="absolute inset-x-0 bottom-0 flex items-center gap-0.5 truncate bg-black/60 px-1.5 py-0.5 text-[10px] font-bold text-white">
                @{e.handle} <ExternalLink className="size-3 shrink-0" aria-hidden />
              </span>
            </a>
          ))}
          <p className="self-end text-[12px] text-muted-foreground">Breakouts doing this</p>
        </div>
      ) : null}
    </li>
  );
}
