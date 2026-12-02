import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { BottomDock } from "@/components/app/BottomDock";
import { chipBase, chipOff, chipOn, igButton } from "@/components/app/ui-classes";
import { GOALS, getPrefs, MAX_ARTISTS, nextStep, normalizeArtist, prefActions, SUGGESTED_ARTISTS, useUserPrefs } from "@/lib/prefs";
import { getState } from "@/lib/store";

export const Route = createFileRoute("/onboarding")({
  validateSearch: (s: Record<string, unknown>): { next?: "plan" } => (s["next"] === "plan" ? { next: "plan" } : {}),
  head: () => ({
    meta: [
      { title: "Quick intro — ReelRaga" },
      { name: "description", content: "Tell ReelRaga your goal and the artists you usually cover. Optional, takes two taps." },
      { property: "og:title", content: "Quick intro — ReelRaga" },
      { property: "og:description", content: "Two quick questions so ReelRaga suggests Reels you'll want to sing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const { next } = Route.useSearch();
  const prefs = useUserPrefs();
  const [draft, setDraft] = useState("");

  const proceed = () => {
    if (next === "plan") {
      navigate({ to: "/plan" });
      return;
    }
    const s = getState();
    navigate({ to: nextStep(getPrefs(), Boolean(s.benchmark) || s.benchmarkSkipped) });
  };
  const skip = () => {
    prefActions.skipOnboarding();
    proceed();
  };
  const done = () => {
    prefActions.completeOnboarding();
    proceed();
  };
  const add = () => {
    if (!normalizeArtist(draft)) return;
    prefActions.addArtist(draft);
    setDraft("");
  };

  const selected = (name: string) => prefs.artists.some((a) => a.toLowerCase() === name.toLowerCase());
  const custom = prefs.artists.filter((a) => !SUGGESTED_ARTISTS.some((s) => s.toLowerCase() === a.toLowerCase()));
  const chips = [...SUGGESTED_ARTISTS, ...custom];
  const full = prefs.artists.length >= MAX_ARTISTS;

  return (
    <>
      <AppHeader
        step={0}
        back
        action={
          <button type="button" onClick={skip} className="px-1 text-[14px] font-semibold text-primary active:opacity-60">
            Skip
          </button>
        }
      />
      <main className="space-y-7 px-4 pb-44 pt-5">
        <section>
          <h1 className="text-[24px] font-extrabold leading-tight tracking-tight">Quick intro, 2 taps</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">Helps us pick Reels you'll actually want to sing. Totally optional.</p>
        </section>

        <section className="space-y-3">
          <h2 className="text-[15px] font-bold">What's your goal right now?</h2>
          <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Your goal">
            {GOALS.map((g) => {
              const on = prefs.goal === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => prefActions.set({ goal: on ? null : g.id })}
                  className={`rounded-xl p-[2px] transition-transform active:scale-[0.98] ${on ? "bg-ig-gradient shadow-ig" : "bg-border"}`}
                >
                  <span className="flex h-full flex-col items-start gap-1.5 rounded-[10px] bg-card p-3 text-left">
                    <span className="text-[24px] leading-none" aria-hidden>
                      {g.emoji}
                    </span>
                    <span className="text-[13px] font-bold leading-tight">{g.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="text-[15px] font-bold">Who do you usually cover?</h2>
            <p className="text-[13px] text-muted-foreground">Pick any — or add your own.</p>
          </div>
          <div className="flex flex-wrap gap-2" aria-label="Artists">
            {chips.map((name) => {
              const on = selected(name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => prefActions.toggleArtist(name)}
                  className={`${chipBase} ${on ? chipOn : chipOff}`}
                >
                  {on && <span aria-hidden>✓</span>}
                  {name}
                </button>
              );
            })}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add an artist, e.g. Sonu Nigam"
              aria-label="Artist name"
              maxLength={40}
              disabled={full}
              className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-[14px] outline-hidden focus:border-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={full || !normalizeArtist(draft)}
              className="inline-flex h-10 shrink-0 items-center gap-1 rounded-lg bg-primary px-3.5 text-[14px] font-semibold text-primary-foreground active:scale-[0.97] disabled:opacity-40"
            >
              <Plus className="size-4" /> Add
            </button>
          </form>
          {full && <p className="text-[12px] text-muted-foreground">That's {MAX_ARTISTS} — remove one to add another.</p>}
        </section>
      </main>

      <BottomDock>
        <button type="button" onClick={done} className={igButton}>
          {next === "plan" ? "Save & back to plan →" : "Continue →"}
        </button>
      </BottomDock>
    </>
  );
}
