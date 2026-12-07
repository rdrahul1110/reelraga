import { RefreshCw, WifiOff } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { secondaryButton } from "./ui-classes";

export function ErrorState({ onRetry, what = "this" }: { onRetry: () => void; what?: string }) {
  return (
    <div role="alert" className="rounded-xl border border-border bg-card p-6 text-center">
      <WifiOff className="mx-auto size-7 text-muted-foreground" aria-hidden />
      <p className="mt-2 text-[15px] font-semibold">We couldn't load {what}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">It's probably the connection. Nothing is lost.</p>
      <button type="button" onClick={onRetry} className={`${secondaryButton} mt-4 h-11`}>
        <RefreshCw className="size-4" /> Try again
      </button>
    </div>
  );
}

export function TileGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-2" aria-busy="true" aria-label="Loading Reels">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-[9/16] w-full rounded-xl" />
          <Skeleton className="mt-1.5 h-4 w-2/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeletons({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-xl" />
      ))}
    </div>
  );
}
