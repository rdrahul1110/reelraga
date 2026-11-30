import { Link, useRouterState } from "@tanstack/react-router";
import { Bookmark, Compass } from "lucide-react";

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const onSaved = path.startsWith("/saved");
  const item = (active: boolean) =>
    `relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${active ? "text-foreground" : "text-muted-foreground"}`;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex h-14">
        <Link to="/" className={item(!onSaved)}>
          {!onSaved && <span className="absolute top-0 h-[2px] w-10 rounded-full bg-primary" />}
          <Compass className="size-6" strokeWidth={!onSaved ? 2.4 : 1.8} />
          Discover
        </Link>
        <Link to="/saved" className={item(onSaved)}>
          {onSaved && <span className="absolute top-0 h-[2px] w-10 rounded-full bg-primary" />}
          <Bookmark className="size-6" strokeWidth={onSaved ? 2.4 : 1.8} />
          Saved
        </Link>
      </div>
    </nav>
  );
}
