import { useState, type CSSProperties, type ReactNode } from "react";
import { Cover } from "@/components/reel/Cover";
import { Frame } from "@/components/script/ShotFrame";
import { useInView, useStill, useTyped } from "@/components/landing/motion";
import type { WallReel } from "@/lib/explore";
import { fmtCount } from "@/lib/format";

/** The real Reel the first screen explains; its notes below were written from watching it. */
const DEMO_REEL = "4055250106747117074";

const STEPS = [
  { title: "See why it worked", body: "The first line, the look, the length. In plain words, for a Reel you like.", ms: 7000 },
  { title: "Answer a few questions", body: "Your story becomes the script. It's never a copy of theirs.", ms: 8500 },
  { title: "Get your shot list", body: "What to film, how close to stand and how long to hold it.", ms: 7000 },
  { title: "Read your lines and film", body: "The teleprompter shows each line for as long as the shot lasts.", ms: 7500 },
];

const at = (ms: number, tilt = 0): CSSProperties => ({ animation: `sticker 0.4s cubic-bezier(0.3,1.5,0.6,1) ${ms}ms both`, ["--tilt" as string]: `${tilt}deg` });
const Sticker = ({ children, style, className = "" }: { children: ReactNode; style: CSSProperties; className?: string }) => (
  <p className={`absolute w-max max-w-[74%] rounded-xl px-3 py-2 text-[15px] font-bold leading-tight ${className}`} style={style}>
    {children}
  </p>
);

function WhyScreen({ reel }: { reel: WallReel | undefined }) {
  return (
    <div className="absolute inset-0">
      <Cover src={reel?.thumb} alt="" />
      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-black/45" />
      <Sticker className="right-3 top-[21%] bg-white text-pop-ink" style={at(500, 3)}>
        One line, there from the first second
      </Sticker>
      <Sticker className="left-3 top-[58%] bg-pop-orange text-pop-ink" style={at(1700, -3)}>
        One still shot, no cuts
      </Sticker>
      <Sticker className="right-3 top-[70%] bg-pop-pink text-pop-ink" style={at(2900, 2)}>
        12 seconds, no talking
      </Sticker>
      {reel && (
        <p className="absolute inset-x-4 bottom-5 text-[14px] font-semibold leading-snug text-white">
          <span className="type-wide block text-[30px]">{fmtCount(reel.views)} views</span>@{reel.handle}, {fmtCount(reel.followers)} followers
        </p>
      )}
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
    <div className="absolute inset-0 flex flex-col justify-center bg-pop-plum px-4 pb-4 pt-9 text-white">
      <p className="max-w-[85%] rounded-2xl rounded-bl-md bg-white/15 px-3.5 py-2.5 text-[15px] font-semibold leading-snug">What did you keep quitting?</p>
      <p className="ml-auto mt-2.5 min-h-[42px] max-w-[85%] rounded-2xl rounded-br-md bg-pop-pink px-3.5 py-2.5 text-[15px] font-semibold leading-snug text-pop-ink">
        {typed}
        {typed.length < answer.length && <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-0.5 bg-pop-ink" style={{ animation: "blink 0.9s steps(1) infinite" }} />}
      </p>
      <div className="mt-4 rounded-2xl bg-white p-4 text-pop-ink" style={{ animation: "rise 0.4s ease-out 2600ms both" }}>
        <p className="text-[14px] font-bold">Your script</p>
        {SCRIPT.map((s, i) => (
          <p key={s.t} className="mt-2.5 text-[17px] font-extrabold leading-tight" style={{ animation: `rise 0.4s ease-out ${3000 + i * 650}ms both` }}>
            <span className="block text-[13px] font-semibold opacity-75">{s.t}</span>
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
    <div className="absolute inset-0 flex flex-col justify-center gap-2.5 bg-pop-orange px-3.5 pb-3 pt-9 text-pop-ink">
      {SHOTS.map((s, i) => (
        <div key={s.size} className="flex items-center gap-3.5 rounded-2xl bg-white p-2.5" style={{ animation: `rise 0.45s ease-out ${300 + i * 900}ms both` }}>
          <Frame shot={{ size: s.size, layout: "full" }} className="h-[118px] w-[66px] shrink-0 rounded-xl" />
          <p className="min-w-0 text-[16px] font-bold leading-snug">
            {s.text}
            <span className="mt-1 block text-[14px] font-medium opacity-75">Hold for {s.sec} seconds</span>
          </p>
        </div>
      ))}
    </div>
  );
}

function PromptScreen() {
  return (
    <div className="absolute inset-0 bg-pop-ink text-white">
      <Frame shot={{ size: "medium", layout: "full" }} className="absolute inset-0 size-full opacity-90" />
      <div className="absolute inset-0 bg-linear-to-b from-pop-ink from-10% via-pop-ink/75 via-45% to-transparent to-80%" />
      <div className="absolute inset-x-5 top-10 space-y-3">
        {SCRIPT.map((s, i) => (
          <p key={s.t} className="type-wide text-[25px]" style={{ lineHeight: 1.1 }}>
            <span className="bg-linear-to-r from-white from-50% to-white/40 to-50% bg-[length:200%_100%] bg-clip-text text-transparent" style={{ animation: `read-along 1.7s linear ${500 + i * 2100}ms both` }}>
              {s.l}
            </span>
          </p>
        ))}
      </div>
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

  return (
    <section id="how" className="scroll-mt-16 overflow-hidden bg-white text-pop-ink">
      <div className="mx-auto grid w-full max-w-[1240px] items-center gap-9 px-5 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16">
        <div className="min-w-0">
          <h2 className="type-wide text-balance text-[38px] sm:text-[60px]">From “what do I post?” to posted</h2>
          <ol className="mt-8 hidden lg:block">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button type="button" onClick={() => go(i)} aria-current={i === step ? "step" : undefined} className={`flex w-full gap-5 rounded-2xl px-5 py-4 text-left transition-colors ${i === step ? "bg-pop-blush" : "hover:bg-pop-blush/40"}`}>
                  <span className={`type-wide w-8 shrink-0 text-[30px] ${i === step ? "" : "opacity-60"}`}>{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block text-[21px] font-extrabold leading-tight tracking-tight">{s.title}</span>
                    <span className={`grid transition-[grid-template-rows] duration-300 ${i === step ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                      <span className="overflow-hidden text-[17px] leading-relaxed">
                        <span className="block pt-1.5">{s.body}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div ref={ref} className="relative mx-auto w-full max-w-[296px] sm:max-w-[320px] lg:max-w-[clamp(270px,calc((100svh-170px)*0.5625),340px)]">
          <div aria-hidden className="absolute -inset-x-8 bottom-[8%] top-[8%] -rotate-6 rounded-[44px] bg-pop-pink sm:-inset-x-16" />
          <div
            className="relative aspect-[9/16] w-full select-none overflow-hidden rounded-[34px] bg-pop-ink ring-[7px] ring-pop-ink"
            onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
            onPointerLeave={() => setHeld(false)}
            data-paused={held}
          >
            <div key={`${step}-${seen}`} className="absolute inset-0" aria-hidden>
              {step === 0 && <WhyScreen reel={reel} />}
              {step === 1 && <ScriptScreen on={seen} still={still} />}
              {step === 2 && <ShotsScreen />}
              {step === 3 && <PromptScreen />}
            </div>
            <div aria-hidden className="absolute inset-x-3.5 top-3.5 z-10 flex gap-1.5">
              {STEPS.map((s, i) => (
                <span key={s.title} className="h-1 flex-1 overflow-hidden rounded-full bg-white/40">
                  <span
                    key={`${i === step}-${run}`}
                    className="block h-full origin-left rounded-full bg-white"
                    style={i < step || (i === step && still) ? undefined : i === step && run ? { animation: `grow ${s.ms}ms linear both`, animationPlayState: held ? "paused" : "running" } : { transform: "scaleX(0)" }}
                    onAnimationEnd={() => i === step && run && go(step + 1)}
                  />
                </span>
              ))}
            </div>
            <button type="button" aria-label="Previous step" onClick={() => go(step - 1)} className="absolute inset-y-0 left-0 z-20 w-1/3 cursor-pointer" />
            <button type="button" aria-label="Next step" onClick={() => go(step + 1)} className="absolute inset-y-0 right-0 z-20 w-2/3 cursor-pointer" />
          </div>
        </div>

        <div aria-live={still ? "polite" : "off"} className="min-h-[96px] text-center lg:hidden">
          <p className="text-[23px] font-extrabold leading-tight tracking-tight">
            {step + 1}. {STEPS[step]!.title}
          </p>
          <p className="mx-auto mt-1.5 max-w-[34ch] text-[17px] leading-relaxed">{STEPS[step]!.body}</p>
        </div>
        <p className="text-center text-[14px] text-pop-ink/75 lg:col-start-2 lg:-mt-5">The Reel is real. The script and shots are an example.</p>
      </div>
    </section>
  );
}
