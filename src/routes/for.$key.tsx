import { useState } from "react";
import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Loader2 } from "lucide-react";
import { dayLabel } from "@/lib/report";
import { inviteQuery, saveAnswer, type Answer, type Invite, type InviteIdea } from "@/lib/invite";

/** A private link for one creator: only their own ideas, one answer each. Public like /early: it opens without the preview key. */
export const Route = createFileRoute("/for/$key")({
  head: () => ({ meta: [{ title: "Reel ideas for you · Riyaz.ai" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ForCreator,
});

const ANSWERS: [Answer, string][] = [["film", "I'd film this"], ["no", "Not for me"]];

function ForCreator() {
  const { key } = Route.useParams();
  const q = useQuery({ ...inviteQuery(key), enabled: useHydrated() });
  const r = q.data;
  return (
    <main className="px-4 pb-12 pt-5">
      <p className="text-[15px] font-extrabold tracking-tight">Riyaz<span className="text-pink-strong">.ai</span></p>
      {!r ? (
        <div className="flex min-h-[60vh] items-center justify-center" role="status">
          <Loader2 className="size-9 animate-spin text-pink-strong motion-reduce:animate-none" aria-hidden />
          <span className="sr-only">Loading your ideas</span>
        </div>
      ) : r.ok ? (
        <Ideas key={key} link={key} r={r} />
      ) : (
        <div className="pt-6">
          <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">{r.reason === "not_found" ? "This link doesn't work" : "We couldn't load your ideas"}</h1>
          <p className="mt-2 text-[15.5px] text-muted-foreground">{r.reason === "not_found" ? "Please check that you opened the full link." : "Please try again in a moment."}</p>
          {r.reason !== "not_found" && <button type="button" onClick={() => void q.refetch()} className="mt-2 min-h-11 text-[15px] font-semibold underline underline-offset-4">{q.isFetching ? "Trying again…" : "Try again"}</button>}
        </div>
      )}
    </main>
  );
}

function Ideas({ link, r }: { link: string; r: Extract<Invite, { ok: true }> }) {
  const [answers, setAnswers] = useState(r.answers);
  const done = r.ideas.filter((x) => answers[x.id]).length, all = done === r.ideas.length;
  return (
    <>
      <h1 className="mt-4 text-balance text-[28px] font-extrabold leading-[1.12] tracking-tight">Hi {r.name}, would you film these?</h1>
      <p className="mt-2 text-[15.5px] leading-relaxed text-muted-foreground">We looked at your Reels on @{r.handle} and wrote {r.ideas.length} opening lines for your next ones. Tap one answer under each. It takes about a minute.</p>
      <div className="mt-5 space-y-3">
        {r.ideas.map((x, i) => (
          <Idea key={x.id} x={x} at={i + 1} answer={answers[x.id]} save={async (v) => {
            const ok = await saveAnswer(link, x.id, v);
            if (ok) setAnswers((a) => ({ ...a, [x.id]: v }));
            return ok;
          }} />
        ))}
      </div>
      <div role="status" className="mt-5 rounded-2xl border border-border bg-card p-4">
        <p className="text-[17px] font-extrabold tracking-tight">{all ? `Thank you, ${r.name}!` : `${done} of ${r.ideas.length} answered`}</p>
        <p className="mt-0.5 text-[15px] text-muted-foreground">{all ? "All your answers are saved. You can close this page." : "Every answer is saved as you tap."}</p>
      </div>
    </>
  );
}

function Idea({ x, at, answer, save }: { x: InviteIdea; at: number; answer: Answer | undefined; save: (v: Answer) => Promise<boolean> }) {
  const [sending, setSending] = useState<Answer | null>(null);
  const [failed, setFailed] = useState(false);
  const send = async (v: Answer) => {
    if (sending || v === answer) return;
    setSending(v);
    setFailed(false);
    setFailed(!(await save(v)));
    setSending(null);
  };
  const on = sending ?? answer;
  return (
    <article className="rounded-2xl border border-border bg-card px-4 pb-1.5 pt-4">
      <h2 className="text-[19px] font-extrabold leading-snug tracking-tight"><span className="text-pink-strong">{at}.</span> “{x.line}”</h2>
      <div role="group" aria-label="Would you film this?" className="mt-3 flex gap-2">
        {ANSWERS.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={on === v} onClick={() => void send(v)} className={`min-h-12 flex-1 rounded-xl border px-3 text-[15px] font-bold active:scale-[0.98] ${on === v ? "border-foreground bg-foreground text-background" : "border-foreground/40 bg-card"}`}>{label}</button>
        ))}
      </div>
      {failed && <p role="alert" className="mt-2 text-[14px] font-semibold text-crowded">That didn't save. Please tap again.</p>}
      <details className="group [&_summary::-webkit-details-marker]:hidden">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14.5px] font-semibold text-muted-foreground">How to film it <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden /></summary>
        <ol className="list-decimal space-y-1 pl-5 text-[14.5px] leading-snug">{x.film.map((s) => <li key={s}>{s}</li>)}</ol>
        {x.from && <p className="pb-2.5 pt-2 text-[14.5px] leading-snug text-muted-foreground">Inspired by <a href={x.from.link} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">{x.from.name ? `your Reel “${x.from.name}”` : `your Reel of ${dayLabel(x.from.day)}`}</a></p>}
      </details>
    </article>
  );
}
