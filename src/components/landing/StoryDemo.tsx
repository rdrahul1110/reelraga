import { useState, type CSSProperties } from "react";
import { Cover } from "@/components/reel/Cover";
import { Frame } from "@/components/script/ShotFrame";
import { useInView, useStill, useTyped } from "@/components/landing/motion";
import type { WallReel } from "@/lib/explore";

/** The real Reel the first screen explains; its notes below were written from watching it. */
const DEMO_REEL = "4055250106747117074";

const STEPS = [
  { title: "See why it worked", body: "The first line, the look and the length, in plain words.", ms: 7000 },
  { title: "Answer a few questions", body: "Your story becomes the script. It's never a copy of theirs.", ms: 8500 },
  { title: "Get your shot list", body: "What to film, how close to stand and how long to hold it.", ms: 7000 },
  { title: "Read your lines and film", body: "The teleprompter shows each line for as long as the shot lasts.", ms: 7500 },
];

const later = (ms: number): CSSProperties => ({ animation: `rise 0.45s ease-out ${ms}ms both` });

const NOTES = ["One line, there from the start", "One still shot, no cuts", "12 seconds, no talking"];
function WhyScreen({ reel }: { reel: WallReel | undefined }) {
  return (
    <div className="absolute inset-0">
      <Cover src={reel?.thumb} alt="" />
      <div className="absolute inset-x-4 bottom-5 space-y-2">
        {NOTES.map((t, i) => (
          <p key={t} className="w-max max-w-full rounded-full bg-paper px-3.5 py-2 text-[14px] leading-tight" style={later(500 + i * 1100)}>
            {t}
          </p>
        ))}
      </div>
    </div>
  );
}

const SCRIPT = [
  { t: "0 to 3 sec", l: "I quit every January." },
  { t: "3 to 8 sec", l: "This time I told nobody." },
  { t: "8 to 12 sec", l: "Day 40. Still here." },
];

function ScriptScreen({ on, still }: { on: boolean; still: boolean }) {
  const answer = "The gym. Every single January.";
  const typed = useTyped(answer, 700, on, still);
  return (
    <div className="absolute inset-0 flex flex-col justify-center bg-paper px-5 pb-4 pt-9">
      <p className="text-[15px] text-dusk/75">What did you keep quitting?</p>
      <p className="mt-1.5 min-h-[46px] text-[17px] font-medium leading-snug">
        {typed}
        {typed.length < answer.length && <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 bg-dusk" style={{ animation: "blink 0.9s steps(1) infinite" }} />}
      </p>
      <div className="mt-6 border-t border-dusk/15 pt-5" style={later(2600)}>
        <p className="text-[15px] text-dusk/75">Your script</p>
        {SCRIPT.map((s, i) => (
          <p key={s.t} className="mt-3 text-[17px] font-medium leading-snug" style={later(3000 + i * 650)}>
            {s.l}
          </p>
        ))}
      </div>
    </div>
  );
}

const SHOTS = [
  { size: "hands_only", text: "Tie your shoes, up close", sec: 3 },
  { size: "full", text: "Walk in, whole body in frame", sec: 5 },
  { size: "medium", text: "Look up, then stop", sec: 4 },
] as const;

function ShotsScreen() {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-4 bg-paper px-5 pb-4 pt-9">
      {SHOTS.map((s, i) => (
        <div key={s.size} className="flex items-center gap-4" style={later(300 + i * 900)}>
          <Frame shot={{ size: s.size, layout: "full" }} className="h-[112px] w-[63px] shrink-0 rounded-lg grayscale" />
          <p className="min-w-0 text-[15px] leading-snug">
            {s.text}
            <span className="mt-1 block text-[14px] text-dusk/75">{s.sec} seconds</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function PromptScreen() {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-6 bg-dusk px-6 text-[24px] font-medium leading-snug text-paper">
      {SCRIPT.map((s, i) => (
        <p key={s.t}>
          <span className="bg-linear-to-r from-paper from-50% to-paper/35 to-50% bg-[length:200%_100%] bg-clip-text text-transparent" style={{ animation: `read-along 1.7s linear ${500 + i * 2100}ms both` }}>
            {s.l}
          </span>
        </p>
      ))}
    </div>
  );
}

/** How it works, played like an Instagram story: it moves on by itself, or tap the sides or a step. */
export function StoryDemo({ reels }: { reels: WallReel[] | undefined }) {
  const still = useStill();
  const [ref, seen] = useInView<HTMLDivElement>(0.45);
  const [step, setStep] = useState(0);
  const [held, setHeld] = useState(false);
  const go = (n: number) => setStep((n + STEPS.length) % STEPS.length);
  const run = seen && !still;
  const reel = reels?.find((r) => r.video_id === DEMO_REEL);
  // Bars are light on the dark screens and dark on the light ones.
  const onDark = step === 0 || step === 3;

  return (
    <section id="how" className="mx-auto w-full max-w-[1080px] scroll-mt-16 px-5 py-12 sm:px-6 sm:py-16">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <h2 className="text-balance text-center text-[28px] font-medium leading-tight tracking-[-0.025em] sm:text-[38px] lg:text-left">How it works</h2>
          <ol className="mt-6 hidden lg:block">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t border-dusk/15 last:border-b">
                <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className={`block w-full py-5 text-left transition-colors ${i === step ? "" : "text-dusk/65 hover:text-dusk"}`}>
                  <span className="block text-[19px] font-medium tracking-tight">
                    {i + 1}. {s.title}
                  </span>
                  <span className={`grid transition-[grid-template-rows] duration-300 ${i === step ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <span className="overflow-hidden text-[16px] leading-relaxed text-dusk/75">
                      <span className="block pt-1">{s.body}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <div
            ref={ref}
            className="relative mx-auto aspect-[9/16] w-full max-w-[270px] select-none overflow-hidden rounded-[30px] bg-paper ring-1 ring-dusk/20 lg:max-w-[clamp(250px,calc((100svh-190px)*0.5625),300px)]"
            onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
            onPointerLeave={() => setHeld(false)}
          >
            <div key={`${step}-${seen}`} className="absolute inset-0" aria-hidden>
              {step === 0 && <WhyScreen reel={reel} />}
              {step === 1 && <ScriptScreen on={seen} still={still} />}
              {step === 2 && <ShotsScreen />}
              {step === 3 && <PromptScreen />}
            </div>
            <div aria-hidden className="absolute inset-x-5 top-4 z-10 flex gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s.title} className={`h-0.5 flex-1 overflow-hidden rounded-full ${onDark ? "bg-paper/35" : "bg-dusk/20"}`}>
                  <span
                    key={`${i === step}-${run}`}
                    className={`block h-full origin-left rounded-full ${onDark ? "bg-paper" : "bg-dusk"}`}
                    style={i < step || (i === step && still) ? undefined : i === step && run ? { animation: `grow ${s.ms}ms linear both`, animationPlayState: held ? "paused" : "running" } : { transform: "scaleX(0)" }}
                    onAnimationEnd={() => i === step && run && go(step + 1)}
                  />
                </span>
              ))}
            </div>
            <button type="button" aria-label="Previous step" onClick={() => go(step - 1)} className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer" />
            <button type="button" aria-label="Next step" onClick={() => go(step + 1)} className="absolute inset-y-0 right-0 z-20 w-2/3 cursor-pointer" />
          </div>
          <div aria-live={still ? "polite" : "off"} className="mt-6 min-h-[84px] text-center lg:hidden">
            <p className="text-[19px] font-medium tracking-tight">
              {step + 1}. {STEPS[step]!.title}
            </p>
            <p className="mx-auto mt-1 max-w-[34ch] text-[16px] leading-relaxed text-dusk/75">{STEPS[step]!.body}</p>
          </div>
          <p className="mt-4 text-center text-[14px] text-dusk/70">Real Reel. The script and shots are an example.</p>
        </div>
      </div>
    </section>
  );
}
