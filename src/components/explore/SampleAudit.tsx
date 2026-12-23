import { HandleForm } from "@/components/explore/HandleForm";

/** Made-up numbers on purpose: this only shows what an audit looks like, and says so. */
const SAMPLE = [30, 42, 36, 100, 33, 45];
const CHANGES = ["Put your line on screen from second one", "Keep it under 15 seconds", "One idea in each Reel"];

/** The "You" tab before anyone shares anything: a clearly labelled sample instead of an empty page. */
export function SampleAudit() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-balance text-[26px] font-extrabold leading-tight tracking-tight">See your own Reels like this</h1>
        <p className="mt-1.5 text-[15px] text-muted-foreground">This is a sample, not a real creator.</p>
      </div>
      <section className="rounded-3xl bg-foreground p-5 text-background" aria-label="Sample audit">
        <p className="text-[14px] opacity-80">Sample: best Reel</p>
        <p className="text-[32px] font-extrabold leading-tight tracking-tight">3.1× their usual</p>
        <div role="img" aria-label="Six sample Reels, one much taller than the rest" className="mt-4 flex h-24 items-end gap-2">
          {SAMPLE.map((h, i) => (
            <span key={i} className={`flex-1 rounded-t-md ${h === 100 ? "bg-ig-pink" : "bg-background/35"}`} style={{ height: `${h}%` }} />
          ))}
        </div>
        <p className="mt-5 text-[15px] font-bold">Three things to change next</p>
        <ol className="mt-1 divide-y divide-background/20 text-[14.5px]">
          {CHANGES.map((c) => (
            <li key={c} className="py-2.5">
              {c}
            </li>
          ))}
        </ol>
      </section>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-[18px] font-extrabold tracking-tight">Start with your handle</h2>
        <p className="mb-3 mt-0.5 text-[14px] text-muted-foreground">See your usual views and 3 Reels that fit you.</p>
        <HandleForm from="you" />
      </section>
    </div>
  );
}
