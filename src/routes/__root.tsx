import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { BottomNav } from "@/components/app/BottomNav";
import { ProfileSheet } from "@/components/app/ProfileSheet";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { cameWithPreviewKey, checkPreviewAccess } from "@/lib/waitlist";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Each content route, / included, sets its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Riyaz — Music Reel trends to shoot-ready plans" },
      {
        name: "description",
        content:
          "Find breakout singing Reels in your exact genre and turn them into a shoot-ready video plan in under 2 minutes.",
      },
      { name: "author", content: "Riyaz" },
      { property: "og:title", content: "Riyaz — Music Reel trends to shoot-ready plans" },
      {
        property: "og:description",
        content: "Find breakout singing Reels in your exact genre and turn them into a shoot-ready video plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      // Reels play in Instagram's official player: open those connections early so the first play starts sooner.
      { rel: "preconnect", href: "https://www.instagram.com" },
      { rel: "preconnect", href: "https://static.cdninstagram.com", crossOrigin: "anonymous" },
      { rel: "dns-prefetch", href: "https://scontent.cdninstagram.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/**
 * App pages open once someone picks a way in on the landing page (explore or their handle); a bare link goes to the landing page first.
 * Open any page once with ?preview=<PREVIEW_KEY> to use the full app on that device.
 */
function PreviewGate({ children, home = false }: { children: ReactNode; home?: boolean }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    const viaLink = cameWithPreviewKey();
    const ok = checkPreviewAccess();
    setAllowed(ok);
    // The tester link unlocks this device, then starts on the landing page like a real visitor.
    if (!ok) void router.navigate({ to: "/", replace: true });
    // Exceptions: the Instagram connect pages, a personal "3 picks" link and the report test page, keep the tester where they are.
    else if (viaLink && !home && !window.location.pathname.startsWith("/connect") && !window.location.pathname.startsWith("/picks") && !window.location.pathname.startsWith("/report")) void router.navigate({ to: "/", replace: true });
  }, [router, home]);
  if (!allowed) return null;
  return <>{children}</>;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // The marketing homepage is full width with no app chrome; every other page is the 430px phone column.
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isHome = path === "/" || path === "/home";

  if (isHome) {
    return (
      <QueryClientProvider client={queryClient}>
        {path === "/home" ? (
          <PreviewGate home>
            <Outlet />
          </PreviewGate>
        ) : (
          <Outlet />
        )}
        <Toaster position="top-center" duration={2200} />
      </QueryClientProvider>
    );
  }

  // Public, without the app around it: the fashion / GRWM early look (part of the waitlist page) and the private link of one creator.
  if (path.startsWith("/early/") || path.startsWith("/for/")) {
    return (
      <QueryClientProvider client={queryClient}>
        <div className="mx-auto min-h-screen w-full max-w-[430px] bg-background sm:border-x sm:border-border">
          <Outlet />
        </div>
        <Toaster position="top-center" duration={2200} />
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <PreviewGate>
      <div className="mx-auto min-h-screen w-full max-w-[430px] bg-background pb-[calc(56px+env(safe-area-inset-bottom))] sm:border-x sm:border-border">
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
      </div>
      <BottomNav />
      <ProfileSheet />
      </PreviewGate>
      <Toaster position="top-center" duration={2200} />
    </QueryClientProvider>
  );
}
