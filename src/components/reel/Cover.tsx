import { useState } from "react";
import { ImageOff } from "lucide-react";

/** A Reel cover. Fills its parent; the parent sets the 9:16 box. */
export function Cover({ src, alt, eager = false, className = "" }: { src: string | null | undefined; alt: string; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`grid size-full place-items-center bg-ig-gradient text-white ${className}`} role="img" aria-label={alt}>
        <span className="flex flex-col items-center gap-1 px-2 text-center">
          <ImageOff className="size-6 opacity-90" aria-hidden />
          <span className="text-[11px] font-semibold leading-tight opacity-95">Tap to watch</span>
        </span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={360}
      height={640}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`size-full select-none object-cover ${className}`}
    />
  );
}
