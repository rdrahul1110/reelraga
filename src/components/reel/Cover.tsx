import { useState } from "react";
import { ImageOff } from "lucide-react";

/** A Reel cover. Fills its parent; the parent sets the 9:16 box. */
export function Cover({ src, alt, eager = false, className = "" }: { src: string | null | undefined; alt: string; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={`grid size-full place-items-center bg-ink text-ink-muted ${className}`} role="img" aria-label={alt}>
        <ImageOff className="size-6" aria-hidden />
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
