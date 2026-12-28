import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import { APP_NICHES } from "@/lib/explore";
import { logEvent, openNiche, type AppNiche } from "@/lib/landing";

/** Every niche in one row on top of the Reels, the same on /browse, /style and /feed. */
export function NicheBar({ active }: { active: AppNiche | "all" }) {
  const navigate = useNavigate();
  const on = useRef<HTMLButtonElement>(null);
  // On a narrow phone the last niches start off screen: bring the open one into view.
  useEffect(() => {
    const row = on.current?.parentElement;
    if (on.current && row) row.scrollLeft = on.current.offsetLeft - (row.clientWidth - on.current.clientWidth) / 2;
  }, [active]);

  const go = (id: AppNiche | "all") => {
    if (id === active) return window.scrollTo({ top: 0, behavior: "smooth" });
    logEvent("niche_tap", { niche: id, from: "bar" });
    window.scrollTo({ top: 0 });
    void navigate({ to: id === "all" ? "/browse" : openNiche(id) });
  };

  return (
    <div className="no-scrollbar relative flex gap-1 overflow-x-auto px-3 pb-2" role="group" aria-label="Niche">
      {[{ id: "all" as const, label: "All" }, ...APP_NICHES].map((n) => (
        <button
          key={n.id}
          ref={n.id === active ? on : undefined}
          type="button"
          aria-pressed={n.id === active}
          onClick={() => go(n.id)}
          className={`min-h-11 min-w-11 shrink-0 rounded-full px-2.5 text-[13px] font-semibold ${n.id === active ? "bg-foreground text-background" : "border border-border bg-card"}`}
        >
          {n.label}
        </button>
      ))}
    </div>
  );
}
