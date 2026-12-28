import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

const TICK_MS = 500;

interface Motion {
  playing: boolean;
  /** The device asks for less motion: every scene stays on one full picture. */
  still: boolean;
  toggle: () => void;
}
const MotionContext = createContext<Motion>({ playing: true, still: false, toggle: () => undefined });
export const useMotion = () => useContext(MotionContext);

export function MotionProvider({ children }: { children: ReactNode }) {
  const [playing, setPlaying] = useState(true);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setStill(m.matches);
    read();
    m.addEventListener("change", read);
    return () => m.removeEventListener("change", read);
  }, []);
  return <MotionContext.Provider value={{ playing: playing && !still, still, toggle: () => setPlaying((p) => !p) }}>{children}</MotionContext.Provider>;
}

/** A small looping clock (two ticks a second) that only runs while its section is on screen. `rest` is the tick shown when motion is reduced. */
export function useScene<T extends HTMLElement>(loop: number, start: number, rest: number): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const { playing, still } = useMotion();
  const [t, setT] = useState(start);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const eye = new IntersectionObserver(([x]) => setSeen(Boolean(x?.isIntersecting)), { threshold: 0.2 });
    eye.observe(ref.current);
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !seen) return;
    const id = window.setInterval(() => setT((n) => (n + 1) % loop), TICK_MS);
    return () => window.clearInterval(id);
  }, [playing, seen, loop]);
  return [ref, still ? rest : t];
}
