/**
 * 年表の行の後ろに敷く、年の縦線と、指している行の期間の縦の帯を描く部品を置く。
 * 縦線を置く年は、目盛りの年と同じ `listYearTicks` が決める。
 */

import TimelineHighlightBand from "@/components/contemporary-series/TimelineHighlightBand";
import CrossFade from "@/components/motion/presence/CrossFade";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";
import { listYearTicks } from "@/lib/series/timeline-bar";

type TimelineGridProps = {
  /** 期間を左端から右端までに当てるシリーズ。 */
  selectedSeries: TimedSeries;
  /** 帯で示す期間で、示さなければ null。 */
  highlightedRange: SeriesTimeRange | null;
};

/**
 * `position` を持つ親の全体に、`selectedSeries` の期間の目盛りの縦線と `highlightedRange` の帯を重ねる。
 * `selectedSeries` が変わると、縦線を前後で重ねて入れ替え、前の期間で描いた帯はすぐに消す。
 */
export default function TimelineGrid({
  selectedSeries,
  highlightedRange,
}: TimelineGridProps) {
  const { id, timeRange: frame } = selectedSeries;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <CrossFade swapKey={id}>
        {listYearTicks(frame).map(({ year, left }) => (
          <div
            key={year}
            style={{ left: `${left * 100}%` }}
            className="absolute inset-y-0 w-px bg-rule"
          />
        ))}
      </CrossFade>
      {/* 帯がカードの丸い角からはみ出さないよう、カードと同じ丸みの枠で切り抜く。 */}
      <div className="absolute inset-x-0 top-0.5 bottom-0 overflow-hidden rounded-t-lg">
        <TimelineHighlightBand
          key={id}
          range={highlightedRange}
          frame={frame}
        />
      </div>
    </div>
  );
}
