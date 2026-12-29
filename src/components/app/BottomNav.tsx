import { Link, useRouterState } from "@tanstack/react-router";
import { Compass, Lightbulb, ListChecks, UserRound } from "lucide-react";
import { appNiche, browseAllStore, discoverPath, startAnswersStore } from "@/lib/landing";
import { useLocal, useProfile } from "@/lib/local";

type Tab = "discover" | "ideas" | "plan" | "you";

export function BottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const profile = useProfile();
  const answers = useLocal(startAnswersStore);
  const all = useLocal(browseAllStore);
  const discover = all ? "/browse" : discoverPath(appNiche(answers, profile), Boolean(profile?.genre));
  const active: Tab =
    path.startsWith("/ideas") || path.startsWith("/songs")
      ? "ideas"
      : path.startsWith("/ready") || path.startsWith("/plan") || path.startsWith("/shoot") || path.startsWith("/checkin")
        ? "plan"
        : path.startsWith("/connect")
          ? "you"
          : "discover";
  const item = (on: boolean) =>
    `relative flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${on ? "text-foreground" : "text-muted-foreground"}`;
  const bar = <span className="absolute top-0 h-[2px] w-10 rounded-full bg-primary" />;
  const tabs: { id: Tab; to: string; label: string; Icon: typeof Compass }[] = [
    { id: "discover", to: discover, label: "Discover", Icon: Compass },
    { id: "ideas", to: "/ideas", label: "Ideas", Icon: Lightbulb },
    { id: "plan", to: "/ready", label: "Plan", Icon: ListChecks },
    { id: "you", to: "/connect", label: "You", Icon: UserRound },
  ];
  // A step that needs one answer (data-no-tabs), such as "Is this your account?", hides the tabs.
  return (
    <nav aria-label="Main" className="[body:has([data-no-tabs])_&]:hidden fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-14">
        {tabs.map(({ id, to, label, Icon }) => (
          <Link key={id} to={to} className={item(active === id)} aria-current={active === id ? "page" : undefined}>
            {active === id && bar}
            <Icon className="size-6" strokeWidth={active === id ? 2.4 : 1.8} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
