import { useEffect, useRef, useState, type ReactNode } from "react";
import { UserRound } from "lucide-react";
import { LogoMark } from "./Logo";
import { openProfile } from "./ProfileSheet";

/**
 * The thin bar on the four main tabs: logo (or a title) on the left, profile on the right.
 * It slides away while scrolling down and comes back on the way up, so Reels get the screen.
 */
export function TopBar({ title, children }: { title?: string; children?: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last.current) < 6) return;
      setHidden(y > last.current && y > 60);
      last.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <header className={`sticky top-0 z-40 bg-background/90 backdrop-blur-md transition-transform duration-200 ${hidden ? "-translate-y-full" : ""}`}>
      <div className="flex h-11 items-center justify-between px-3">
        <span className="flex min-w-0 items-center gap-1.5">
          <LogoMark className="size-6 shrink-0" />
          <span className="truncate text-[17px] font-extrabold tracking-tight">{title ?? "Riyaz"}</span>
        </span>
        <button type="button" onClick={openProfile} aria-label="Your preferences" className="grid size-10 place-items-center rounded-full border border-border bg-card active:scale-95">
          <UserRound className="size-5" aria-hidden />
        </button>
      </div>
      {children}
    </header>
  );
}
