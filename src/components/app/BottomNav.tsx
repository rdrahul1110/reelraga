import { Link, useRouterState } from "@tanstack/react-router";
import { Bookmark, Compass, ListChecks } from "lucide-react";
import { useProfile } from "@/lib/local";

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const hasProfile = Boolean(useProfile()?.genre);
  const active: "discover" | "plan" | "saved" =
    path.startsWith("/plan") ? "plan" : path.startsWith("/ready") || path.startsWith("/checkin") ? "saved" : "discover";
  const item = (on: boolean) =>
    `relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${on ? "text-foreground" : "text-muted-foreground"}`;
  const bar = <span className="absolute top-0 h-[2px] w-10 rounded-full bg-primary" />;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex h-14">
        <Link to={hasProfile ? "/feed" : "/start"} className={item(active === "discover")}>
          {active === "discover" && bar}
          <Compass className="size-6" strokeWidth={active === "discover" ? 2.4 : 1.8} />
          Discover
        </Link>
        <Link to="/plan" className={item(active === "plan")}>
          {active === "plan" && bar}
          <ListChecks className="size-6" strokeWidth={active === "plan" ? 2.4 : 1.8} />
          Plan
        </Link>
        <Link to="/ready" className={item(active === "saved")}>
          {active === "saved" && bar}
          <Bookmark className="size-6" strokeWidth={active === "saved" ? 2.4 : 1.8} />
          Saved
        </Link>
      </div>
    </nav>
  );
}
