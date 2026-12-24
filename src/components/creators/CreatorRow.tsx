import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Plus } from "lucide-react";
import { followStore, isFollowed, knownFor, sizeLine, toggleFollow, type Creator } from "@/lib/creators";
import { logEvent } from "@/lib/landing";
import { useLocal } from "@/lib/local";

export type CreatorFrom = "feed" | "list" | "similar";

/** Round picture: the cover of their best Reel (profile photo links expire), or their first letter. */
export function CreatorPic({ src, handle, className = "size-14" }: { src: string | null; handle: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-primary-soft text-[18px] font-bold uppercase text-primary-strong ${className}`} aria-hidden>
      {src && !failed ? (
        <img src={src} alt="" width={112} height={112} loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} className="size-full object-cover object-[50%_40%]" />
      ) : (
        handle.replace(/[^a-z0-9]/gi, "").charAt(0)
      )}
    </span>
  );
}

export function FollowButton({ c, big = false }: { c: Pick<Creator, "handle" | "niche">; big?: boolean }) {
  const on = isFollowed(useLocal(followStore), c.handle);
  const Icon = on ? Check : Plus;
  // Quiet in lists, so three of them don't shout; solid on the creator's own page.
  const look = on ? "bg-secondary text-foreground" : big ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground";
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`${on ? "Following" : "Follow"} @${c.handle} in Riyaz`}
      onClick={() => logEvent("creator_follow", { handle: c.handle, on: toggleFollow(c) })}
      className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full text-[13px] font-semibold active:scale-95 ${big ? "flex-1 px-4 text-[14px]" : "px-3"} ${look}`}
    >
      {big && <Icon className="size-4" aria-hidden />} {on ? "Following" : "Follow"}
    </button>
  );
}

/** One creator in a list: who, how it went, what they are known for, and follow. */
export function CreatorRow({ c, from }: { c: Creator; from: CreatorFrom }) {
  const known = knownFor(c);
  return (
    <li className="flex items-center gap-2 py-2.5">
      <Link
        to="/creator/$handle"
        params={{ handle: c.handle }}
        search={{ n: c.niche }}
        onClick={() => logEvent("creator_open", { from, handle: c.handle })}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 active:opacity-70"
      >
        <CreatorPic src={c.cover} handle={c.handle} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold">@{c.handle}</span>
          <span className="block text-[12.5px] leading-snug text-muted-foreground tabular-nums">{sizeLine(c)}</span>
          {known && <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug">{known}</span>}
        </span>
      </Link>
      <FollowButton c={c} />
    </li>
  );
}
