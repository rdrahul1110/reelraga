import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Lock, LockOpen, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { Skeleton } from "@/components/ui/skeleton";
import { fmtCount } from "@/lib/format";
import { disconnect, myConnectionQuery, startConnect } from "@/lib/igAuth";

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
      <AppHeader back title="Connect Instagram" />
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
            <p className="mt-4 text-[14px] text-muted-foreground">We'll read your Reel stats and build your report. This part is coming next in the beta.</p>
            <div className="mt-5 grid gap-2">
              <Link to="/home" className={igButton}>
                Back to Riyaz
              </Link>
              <button type="button" onClick={() => void remove()} className={secondaryButton}>
                Disconnect and delete my data
              </button>
            </div>
          </section>
        ) : (
          <>
            <section className="text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-ig-gradient text-primary-foreground shadow-ig">
                <LockOpen className="size-8" aria-hidden />
              </span>
              <h1 className="mt-4 text-[24px] font-extrabold leading-tight">See the numbers only you can see</h1>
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
