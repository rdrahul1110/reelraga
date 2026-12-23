import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Lock, LockOpen, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { TopBar } from "@/components/app/TopBar";
import { SampleAudit } from "@/components/explore/SampleAudit";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtCount } from "@/lib/format";
import { disconnect, myConnectionQuery, myReportQuery, startConnect, type IgReport } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/")({
  head: () => ({ meta: [{ title: "Connect Instagram — Riyaz.ai" }] }),
  component: ConnectPage,
});

const PROMISES = [
  { Icon: ShieldCheck, text: "We only read your Reel stats." },
  { Icon: Lock, text: "We can't post, message, or see your password." },
  { Icon: Trash2, text: "Disconnect any time and we delete your data." },
];

const NEEDS = ["Your Instagram is a Creator (or Business) account", "It's linked to your Facebook account (Accounts Center)", "You're on the Riyaz beta tester list"];

function ConnectPage() {
  const qc = useQueryClient();
  const conn = useQuery(myConnectionQuery);
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    try {
      await startConnect();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm("Disconnect Instagram and delete your stats from Riyaz?")) return;
    try {
      await disconnect();
      await qc.invalidateQueries({ queryKey: ["ig-connection"] });
      toast("Disconnected. Your data is deleted.");
    } catch (e) {
      toast((e as Error).message);
    }
  };

  const c = conn.data;
  return (
    <>
      <TopBar title="You" />
      <main className="space-y-5 px-5 pb-10 pt-6">
        {conn.isPending ? (
          <Skeleton className="h-48 rounded-2xl" />
        ) : c?.connected ? (
          <section className="rounded-2xl border border-border bg-card p-5 text-center">
            {c.profile_picture_url ? (
              <img src={c.profile_picture_url} alt="" className="mx-auto size-20 rounded-full object-cover ring-2 ring-ig-pink" />
            ) : (
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
                <Check className="size-8" aria-hidden />
              </span>
            )}
            <p className="mt-3 text-[13px] font-semibold text-opportunity-strong">Connected</p>
            <p className="text-[22px] font-extrabold">@{c.username}</p>
            <p className="mt-1 text-[14px] text-muted-foreground tabular-nums">
              {fmtCount(c.followers)} followers · {fmtCount(c.media_count)} posts
            </p>
            <div className="mt-5 grid gap-2">
              <Link to="/connect/me" className={igButton}>
                See your first insight
              </Link>
              <Link to="/connect/reels" className={secondaryButton}>
                Your Reel report cards
              </Link>
              <button type="button" onClick={() => void go()} disabled={busy} className={secondaryButton}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                Reconnect to update permissions
              </button>
              <button type="button" onClick={() => void remove()} className={secondaryButton}>
                Disconnect and delete my data
              </button>
            </div>
          </section>
        ) : null}
        {c?.connected ? <ReportCard /> : null}
        {conn.isPending || c?.connected ? null : (
          <>
            <SampleAudit />
            <section className="border-t border-border pt-7 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground shadow-ig">
                <LockOpen className="size-8" aria-hidden />
              </span>
              <h2 className="mt-4 text-[22px] font-extrabold leading-tight">Go deeper: connect Instagram</h2>
              <p className="mt-2 text-[15px] text-muted-foreground">
                Where viewers swipe away, how long they watch, and what they share, for every Reel.
              </p>
            </section>

            <ul className="space-y-2.5 rounded-2xl border border-border bg-card p-4">
              {PROMISES.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-[14px] font-semibold">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary-strong">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <button type="button" onClick={() => void go()} disabled={busy} className={igButton}>
              {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <LockOpen className="size-5" aria-hidden />}
              Connect Instagram
            </button>

            <section className="rounded-2xl bg-secondary p-4">
              <p className="text-[13px] font-bold">Before you connect</p>
              <ul className="mt-2 space-y-1.5">
                {NEEDS.map((n) => (
                  <li key={n} className="flex items-start gap-2 text-[13px] text-muted-foreground">
                    <Check className="mt-0.5 size-4 shrink-0 text-opportunity-strong" aria-hidden /> {n}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] text-muted-foreground">
                You'll log in on Meta's own screen. It may say the app is in development: that's normal for beta testers.
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}

const fmtN = (n: number | null | undefined) => (n == null ? "—" : Math.round(n).toLocaleString("en-IN"));

/** The creator's latest report: built nightly from Instagram's own stats (numbers from SQL, words from Gemini). */
function ReportCard() {
  const rep = useQuery(myReportQuery);
  if (rep.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  const r: IgReport | null | undefined = rep.data;
  if (!r) return <p className="text-center text-[14px] text-muted-foreground">Your first report is being prepared. Check back in a little while.</p>;
  const u = r.key_stats?.usual;
  const split = r.key_stats?.hook_split;
  return (
    <section className="space-y-3">
      <div className="rounded-2xl bg-ig-gradient p-4 text-primary-foreground">
        <p className="text-[11px] font-bold uppercase tracking-wider opacity-90">Your report · {r.key_stats?.reels_analysed ?? 0} Reels</p>
        <p className="mt-1 text-[17px] font-extrabold leading-snug">{r.verdict}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Usual views", fmtN(u?.views)],
          ["Skip in 3s", u?.skip == null ? "—" : `${Math.round(u.skip)}%`],
          ["Avg watch", u?.watch_s == null ? "—" : `${u.watch_s}s`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-2.5">
            <p className="text-[18px] font-extrabold tabular-nums">{value}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      {split?.views_good_hook != null && split.views_weak_hook != null ? (
        <p className="rounded-xl bg-secondary p-3 text-[13px]">
          Reels where fewer people swiped away early averaged <b className="tabular-nums">{fmtN(split.views_good_hook)}</b> views, vs{" "}
          <b className="tabular-nums">{fmtN(split.views_weak_hook)}</b> for the rest.
        </p>
      ) : null}
      <p className="pt-1 text-[15px] font-extrabold">Your 3 fixes</p>
      {r.fixes.map((f) => (
        <div key={f.title} className="rounded-2xl border border-border bg-card p-3.5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[14px] font-extrabold leading-snug">{f.title}</p>
            <span className="shrink-0 rounded-full bg-opportunity-soft px-2 py-0.5 text-[11px] font-bold text-opportunity-strong">{f.effort}</span>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">{f.why}</p>
        </div>
      ))}
      {r.next_shoot ? (
        <div className="rounded-2xl bg-ink p-4 text-ink-foreground">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">Shoot this next</p>
          <p className="mt-1 text-[14px] font-bold">{r.next_shoot.idea}</p>
          <p className="mt-1 text-[13px] text-ink-muted">Opening: {r.next_shoot.opening}</p>
        </div>
      ) : null}
      <p className="text-center text-[11px] text-muted-foreground">Updated {new Date(r.created_at).toLocaleString("en-IN")} · from your Instagram stats</p>
    </section>
  );
}
