import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute, Link, useHydrated, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { TopBar } from "@/components/app/TopBar";
import { CreatorReport, type ReportMe } from "@/components/explore/CreatorReport";
import { Competitors } from "@/components/explore/Competitors";
import { CARD, CreatorIdeas } from "@/components/explore/FirstLook";
import { cleanHandle, handleOk, handlePicksQuery, isAppNiche, namesFrom, stillReading } from "@/lib/explore";
import { markMyDevice } from "@/lib/invite";
import type { AppNiche } from "@/lib/landing";
import { useLocal } from "@/lib/local";
import { creatorReportQuery, reportCodeStore, reportProblem, waiting } from "@/lib/report";

/** TEST PAGE, linked from nowhere: the same report as /picks, with the newest rules and the AI key for tests. It needs the code from the link. */
export const Route = createFileRoute("/report")({
  // A handle or code made of digits arrives as a number.
  validateSearch: ({ h, n, c, code, me, flow }: { h?: unknown; n?: unknown; c?: unknown; code?: unknown; me?: unknown; flow?: unknown }): { h?: string; n?: AppNiche; c?: string; code?: string; me?: string; flow?: 2 | 3 } => ({
    ...(typeof h === "string" || typeof h === "number" ? { h: String(h).slice(0, 120) } : {}),
    ...(isAppNiche(n) ? { n } : {}),
    ...((typeof c === "string" && c) || typeof c === "number" ? { c: String(c).slice(0, 100) } : {}),
    ...(typeof code === "string" || typeof code === "number" ? { code: String(code).slice(0, 40) } : {}),
    ...(typeof me === "string" || typeof me === "number" ? { me: String(me).slice(0, 40) } : {}),
    // 2: only the part where they name a creator they admire, without waiting for the 3 ideas.
    // 3: we find their closest competitors ourselves, nobody has to be named.
    ...(String(flow) === "2" ? { flow: 2 as const } : String(flow) === "3" ? { flow: 3 as const } : {}),
  }),
  head: () => ({ meta: [{ title: "Your report · Riyaz.ai" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: ReportPage,
});

function ReportPage() {
  const hydrated = useHydrated();
  const { h, n, c, code: given, me: device, flow } = Route.useSearch();
  const kept = useLocal(reportCodeStore);
  useEffect(() => { if (given) reportCodeStore.set(given); }, [given]);
  // Our own laptop and phone: opened once with the private link, they have no daily limit.
  const [mine, setMine] = useState<boolean | null>(null);
  useEffect(() => { if (device) void markMyDevice(device).then(setMine); }, [device]);
  const code = given ?? kept ?? "";
  const handle = cleanHandle(h ?? "");
  const ready = hydrated && handleOk(handle);
  const q = useQuery({ ...handlePicksQuery(handle, n ?? null), enabled: ready && !!code && flow !== 3 }); // the search reads the page itself: one look-up less
  // Both start at once: the Reels are already being watched while the profile is still loading.
  const report = useQuery({ ...creatorReportQuery(handle, code), enabled: ready && !!code && !flow }).data;
  const slow = stillReading(q.data);
  // The numbers are ready a few seconds before the profile with its picks. Nothing that needs the profile shows while the ideas are being made.
  const me = q.data?.ok && !slow ? q.data : !q.data && waiting(report) && report?.ok && report.numbers ? ({ ok: true, handle, picks: [] } as unknown as ReportMe) : null;
  return (
    <>
      <TopBar title="Your report" />
      <main className="space-y-3.5 px-4 pb-10 pt-1">
        {mine !== null && <p role="status" className={`${CARD} text-[15.5px] font-semibold`}>{mine ? "This browser is set up. You can test as many accounts as you like on it." : "We couldn't set up this browser. Please open the full link again."}</p>}
        {!hydrated ? null : !code ? (
          <p className={`${CARD} text-[15.5px]`}>{reportProblem("code")}</p>
        ) : !ready ? (
          <Ask flow={flow} note={handle ? reportProblem("bad_handle") : undefined} />
        ) : flow === 3 ? (
          <div key={handle} className="space-y-3.5"><Competitors handle={handle} code={code} /></div>
        ) : flow && me ? (
          <div key={handle} className="space-y-3.5">
            <h1 className="pt-1 text-[22px] font-extrabold tracking-tight">Ideas for @{handle}</h1>
            <CreatorIdeas r={me} names={namesFrom(c)} n={n} page="/report" code={code} flow={flow} />
            <Link to="/report" search={{ flow }} className="inline-flex min-h-11 items-center text-[14.5px] font-semibold underline underline-offset-4">Try another account</Link>
          </div>
        ) : me ? (
          <CreatorReport key={handle} me={me} code={code} names={namesFrom(c)} n={n} page="/report" like instead={(reason, again) => <><Ask note={reportProblem(reason)} />{again}</>} />
        ) : !q.data || slow || q.data.ok ? (
          <Waiting title={`Reading @${handle}`}>{slow ? "This account takes a little longer to read, about a minute. Keep this page open." : "Looking at the public page and Reels. A few seconds."}</Waiting>
        ) : (
          <Ask flow={flow} note={reportProblem(q.data.reason)} />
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

function Ask({ note, flow }: { note?: string | undefined; flow?: 2 | 3 | undefined }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  return (
    <form
      noValidate
      className="space-y-3 pt-3"
      onSubmit={(e) => {
        e.preventDefault();
        const h = cleanHandle(text);
        if (h) void navigate({ to: "/report", search: { h, ...(flow ? { flow } : {}) } });
      }}
    >
      <h1 className="text-[26px] font-extrabold leading-tight tracking-tight">Which account?</h1>
      {note && <p role="status" className="text-[15.5px] font-semibold text-crowded">{note}</p>}
      <label className="flex items-center rounded-xl border border-foreground/50 bg-card pl-3.5 focus-within:border-foreground">
        <span className="sr-only">Instagram handle</span>
        <span aria-hidden className="text-[17px] font-bold text-muted-foreground">@</span>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="instagram_handle" maxLength={100} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" className="min-h-12 w-full min-w-0 bg-transparent px-2 text-[17px] font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground" />
      </label>
      <button type="submit" className="min-h-13 w-full rounded-xl bg-pink-strong text-[16px] font-bold text-primary-foreground active:scale-[0.99]">{flow === 3 ? "Find creators close to me" : flow ? "Next: name a creator" : "Show the report"}</button>
    </form>
  );
}
