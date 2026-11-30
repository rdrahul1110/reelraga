import type { Saturation } from "@/data/mockData";

const MAP: Record<Saturation, { label: string; dot: string; cls: string }> = {
  opportunity: { label: "Opportunity", dot: "🟢", cls: "bg-opportunity-soft text-opportunity" },
  rising: { label: "Rising", dot: "🟡", cls: "bg-rising-soft text-rising" },
  crowded: { label: "Crowded", dot: "🔴", cls: "bg-crowded-soft text-crowded" },
};

export function SaturationPill({ status }: { status: Saturation }) {
  const s = MAP[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      <span className="text-[8px]" aria-hidden>
        {s.dot}
      </span>
      {s.label}
    </span>
  );
}
