import { useEffect, useState } from "react";
import { FeedScreen, Phone, PlanScreen, ReelPlayerScreen, ReelScreen } from "./AppScreens";

const SCENES = [
  { caption: "Every day, creators post Reels.", sub: "This is a real one we studied.", Screen: ReelPlayerScreen },
  { caption: "Some of them take off.", sub: "We find them for you, from creators your size.", Screen: FeedScreen },
  { caption: "We show you why it worked.", sub: "The first second, the words on screen, the light.", Screen: ReelScreen },
  { caption: "You get a simple plan.", sub: "Shoot your next Reel today, on your phone.", Screen: PlanScreen },
] as const;

const SCENE_MS = 4500;

/** The four-scene story that explains the product, using real app screens with live data. */
export function StoryPhone() {
  const [n, setN] = useState(0);
  // Which real Reel to feature; moves on every time the story loops.
  const [loop, setLoop] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => {
      setN((x) => {
        if (x + 1 >= SCENES.length) {
          setLoop((l) => l + 1);
          return 0;
        }
        return x + 1;
      });
    }, SCENE_MS);
    return () => clearTimeout(t);
  }, [n, paused]);

  const s = SCENES[n] ?? SCENES[0];
  const Screen = s.Screen;
  return (
    <div className="flex flex-col items-center gap-5" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative">
        <div className="pointer-events-none absolute -inset-6 rounded-[60px] bg-ig-gradient opacity-20 blur-2xl" aria-hidden />
        <Phone className="relative">
          <div className="flex gap-1 bg-card px-3 pt-1" aria-hidden>
            {SCENES.map((_, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                <span
                  key={`${n}-${i}`}
                  className={`block h-full origin-left rounded-full bg-ig-gradient ${i < n ? "w-full" : i === n ? "w-full animate-[grow_4.5s_linear_both]" : "w-0"}`}
                />
              </span>
            ))}
          </div>
          <div key={`${loop}-${n}`} className="h-full animate-rise" aria-hidden>
            <Screen pick={loop} />
          </div>
        </Phone>
      </div>
      <div className="min-h-[84px] max-w-sm text-center" aria-live="polite">
        <p key={`c${n}`} className="animate-rise text-[24px] font-extrabold leading-tight tracking-tight sm:text-[28px]">
          {s.caption}
        </p>
        <p key={`s${n}`} className="mt-1.5 animate-rise text-[15px] text-muted-foreground">
          {s.sub}
        </p>
      </div>
      <div className="flex gap-2">
        {SCENES.map((sc, i) => (
          <button
            key={sc.caption}
            type="button"
            onClick={() => setN(i)}
            aria-label={`Show step ${i + 1}: ${sc.caption}`}
            className={`h-2.5 rounded-full transition-all ${i === n ? "w-7 bg-ig-gradient" : "w-2.5 bg-border hover:bg-muted-foreground"}`}
          />
        ))}
      </div>
    </div>
  );
}
