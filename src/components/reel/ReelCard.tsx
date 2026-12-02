import { useState } from "react";
import { ChevronDown, ExternalLink, Heart } from "lucide-react";
import type { Video } from "@/data/mockData";
import { FEEDBACK_OPTIONS, type CardFeedback } from "@/lib/demandLog";
import { fmtCount, fmtOutlier, isSimilarStage, type FollowerTier } from "@/lib/discovery";
import { actions, useAppState } from "@/lib/store";
import { CreatorAvatar } from "./CreatorAvatar";
import { ReelThumb } from "./ReelThumb";
import { SaturationPill } from "./SaturationPill";

interface Props {
  video: Video;
  tier: FollowerTier;
  note?: string;
  eager?: boolean;
  /** Shows the one-tap feedback row (feed only). */
  feedback?: { value: CardFeedback | null; onPick: (f: CardFeedback) => void };
}

export function ReelCard({ video, tier, note, eager = false, feedback }: Props) {
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const { savedReelIds } = useAppState();
  const saved = savedReelIds.includes(video.id);
  const similar = isSimilarStage(video, tier);
  const topOutlier = video.outlier_score >= 5;

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card" data-testid="reel-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full gap-3 p-3 text-left transition-transform active:scale-[0.99]"
      >
        <ReelThumb video={video} eager={eager} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <CreatorAvatar handle={video.handle} ring={topOutlier} />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold">@{video.handle}</p>
              <p className="text-[11px] tabular-nums text-muted-foreground">{fmtCount(video.creator_followers)} followers</p>
            </div>
          </div>
          {similar && (
            <span className="w-fit rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground">
              Similar stage
            </span>
          )}
          <p className="text-[13px] font-medium leading-snug text-foreground">{video.song}</p>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="text-[17px] font-extrabold">🔥 {fmtOutlier(video.outlier_score)} usual</span>
            <span className="text-[13px] font-semibold">{fmtCount(video.views)} views</span>
            <span className="text-[12px] text-muted-foreground">{video.posted_days_ago}d ago</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <SaturationPill status={video.saturation_status} />
            {note && note !== "Exact match" && (
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">{note}</span>
            )}
          </div>
          {video.saturation_status === "crowded" && video.twist_tip && (
            <p className="rounded-lg bg-rising-soft px-2.5 py-1.5 text-[12px] leading-snug text-foreground">
              💡 <span className="font-semibold">Twist tip:</span> {video.twist_tip}
            </p>
          )}
          <span className="mt-auto flex items-center gap-1 text-[12px] font-semibold text-muted-foreground">
            {open ? "Hide" : "Why it worked"}
            <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </div>
      </button>

      <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <dl className="mx-3 mb-3 grid gap-2.5 rounded-lg bg-background p-3 text-[13px]">
            {[
              ["Hook Pattern", video.hook_pattern],
              ["Format", video.format_summary],
              ["Emotional Angle", video.emotional_angle],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Caption</dt>
              <dd className="italic text-muted-foreground">“{video.caption_snippet}”</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-border px-3 py-2">
        <a
          href={video.permalink}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary"
        >
          Open on Instagram <ExternalLink className="size-3.5" />
        </a>
        <button
          type="button"
          aria-label={saved ? "Remove from saved" : "Save reel"}
          aria-pressed={saved}
          onClick={() => {
            actions.toggleSavedReel(video.id);
            setBump((b) => b + 1);
          }}
          className="grid size-9 place-items-center rounded-full active:scale-90"
        >
          <Heart
            key={bump}
            className={`size-6 ${bump > 0 ? "animate-pop" : ""} ${saved ? "fill-ig-pink text-ig-pink" : "text-foreground"}`}
          />
        </button>
      </div>

      {feedback && (
        <div className="grid grid-cols-4 divide-x divide-border border-t border-border" role="group" aria-label="Quick feedback">
          {FEEDBACK_OPTIONS.map((o) => {
            const on = feedback.value === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => feedback.onPick(o.id)}
                className={`flex min-w-0 flex-col items-center justify-start gap-0.5 px-1 py-2 text-center text-[11px] font-semibold leading-tight transition-colors active:scale-95 ${on ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}
              >
                <span aria-hidden className={`text-[16px] leading-none ${on ? "animate-pop" : ""}`}>
                  {o.emoji}
                </span>
                {o.label}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}
