import { useEffect, useRef, useState } from "react";

/** True when the visitor asked their device for less movement. */
export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return still;
}

/** Is this element on screen? Used so nothing plays while nobody is looking. */
export function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { threshold });
    o.observe(el);
    return () => o.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

/** Text that types itself out. Shows everything at once when the visitor prefers no movement. */
export function useTyped(text: string, delay: number, on: boolean, still: boolean): string {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!on) return setN(0);
    if (still) return setN(text.length);
    let i = 0;
    let tick: number | undefined;
    const start = window.setTimeout(() => {
      tick = window.setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) window.clearInterval(tick);
      }, 45);
    }, delay);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(tick);
    };
  }, [text, delay, on, still]);
  return text.slice(0, n);
}
