import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { useStill } from "@/components/landing/motion";
import { openingLinesQuery, type OpeningLine } from "@/lib/explore";
import { fmtCount } from "@/lib/format";

function Row({ lines, back = false, seconds }: { lines: OpeningLine[]; back?: boolean; seconds: number }) {
  const half = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 items-center">
      {lines.map((l) => (
        <li key={l.video_id} className="flex shrink-0 items-center gap-3 pr-10 sm:gap-4 sm:pr-14">
          <span className="h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-pop-ink/15 sm:h-20 sm:w-14">
            {l.thumb && <img src={l.thumb} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}
          </span>
          <span className="type-wide text-[24px] sm:text-[36px]">{l.line}</span>
          <span className="shrink-0 rounded-full bg-pop-ink px-3 py-1 text-[13px] font-bold text-white sm:text-[15px]">{fmtCount(l.views)} views</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee-row flex w-max" style={{ ["--marquee-time" as string]: `${seconds}s`, animationDirection: back ? "reverse" : "normal" }}>
      {half(false)}
      {half(true)}
    </div>
  );
}

/** Real first lines from real Reels, running past like captions. */
export function LinesBand() {
  const q = useQuery(openingLinesQuery("fitness"));
  const still = useStill();
  const [paused, setPaused] = useState(false);
  const lines = (q.data ?? []).filter((l) => l.line.length <= 64);
  if (lines.length < 4) return null;
  const mid = Math.ceil(lines.length / 2);
  return (
    <section aria-labelledby="lines-h" data-paused={paused} className="overflow-hidden bg-pop-orange py-9 text-pop-ink sm:py-12">
      <div className="mx-auto mb-6 flex w-full max-w-[1240px] items-center justify-between gap-4 px-5 sm:px-6">
        <h2 id="lines-h" className="text-[17px] font-bold sm:text-[19px]">
          First lines that made people stop scrolling
        </h2>
        {!still && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play the lines" : "Pause the lines"} className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-pop-ink">
            {paused ? <Play className="size-4 fill-current" aria-hidden /> : <Pause className="size-4 fill-current" aria-hidden />}
          </button>
        )}
      </div>
      <div className={`space-y-5 ${still ? "no-scrollbar overflow-x-auto" : ""}`}>
        <Row lines={lines.slice(0, mid)} seconds={mid * 9} />
        <Row lines={lines.slice(mid)} back seconds={mid * 10} />
      </div>
    </section>
  );
}
