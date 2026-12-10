import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { igButton, secondaryButton } from "@/components/app/ui-classes";
import { fmtCount } from "@/lib/format";
import { finishConnect, type IgConnection } from "@/lib/igAuth";

export const Route = createFileRoute("/connect/callback")({
  head: () => ({ meta: [{ title: "Connecting Instagram — Riyaz.ai" }] }),
  component: Callback,
});

type State = { kind: "working" } | { kind: "done"; c: IgConnection } | { kind: "cancelled" } | { kind: "error"; message: string };

/** Meta sends the creator back here with a one-time code; the backend swaps it for a stored token. */
function Callback() {
  const qc = useQueryClient();
  const [st, setSt] = useState<State>({ kind: "working" });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // the code can only be used once
    ran.current = true;
    const q = new URLSearchParams(window.location.search);
    const code = q.get("code");
    const state = q.get("state");
    // Remove the one-time code from the address bar.
    window.history.replaceState(null, "", window.location.pathname);
    if (q.get("error") || q.get("error_reason")) {
      setSt({ kind: "cancelled" });
      return;
    }
    if (!code || !state) {
      setSt({ kind: "error", message: "The login didn't come back with the details we need. Please try again." });
      return;
    }
    finishConnect(code, state)
      .then((c) => {
        setSt({ kind: "done", c });
        void qc.invalidateQueries({ queryKey: ["ig-connection"] });
      })
      .catch((e: Error) => setSt({ kind: "error", message: e.message }));
  }, [qc]);

  return (
    <>
      <AppHeader title="Connect Instagram" />
      <main className="px-5 pb-10 pt-10 text-center">
        {st.kind === "working" && (
          <div className="space-y-3">
            <Loader2 className="mx-auto size-10 animate-spin text-pink-strong" aria-hidden />
            <p className="text-[18px] font-extrabold">Connecting your Instagram…</p>
            <p className="text-[14px] text-muted-foreground">This takes a few seconds.</p>
          </div>
        )}

        {st.kind === "done" && (
          <div className="animate-rise space-y-4">
            {st.c.profile_picture_url ? (
              <img src={st.c.profile_picture_url} alt="" className="mx-auto size-20 rounded-full object-cover ring-2 ring-ig-pink" />
            ) : (
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-ig-gradient text-primary-foreground">
                <Check className="size-8" aria-hidden />
              </span>
            )}
            <div>
              <p className="text-[13px] font-semibold text-opportunity-strong">You're connected</p>
              <p className="text-[24px] font-extrabold">Hi @{st.c.username}</p>
              <p className="mt-1 text-[14px] text-muted-foreground tabular-nums">
                {fmtCount(st.c.followers)} followers · {fmtCount(st.c.media_count)} posts
              </p>
            </div>
            <p className="text-[14px] text-muted-foreground">Next, we'll read your Reels and show you what's working.</p>
            <Link to="/connect/me" className={igButton}>
              Show me my Reels
            </Link>
          </div>
        )}

        {(st.kind === "cancelled" || st.kind === "error") && (
          <div className="animate-rise space-y-4">
            <span className="mx-auto grid size-16 place-items-center rounded-full bg-secondary">
              <X className="size-7 text-muted-foreground" aria-hidden />
            </span>
            <p className="text-[20px] font-extrabold">{st.kind === "cancelled" ? "No problem. Nothing was shared." : "We couldn't connect"}</p>
            {st.kind === "error" && <p className="text-[14px] text-muted-foreground">{st.message}</p>}
            <Link to="/connect" className={secondaryButton}>
              Try again
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
