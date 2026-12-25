/**
 * 年表の行の後ろに敷く、年の縦線と、マウスを載せた行の期間の縦の帯を描く部品を置く。
 * 縦線を置く年は、目盛りの年と同じ `listYearTicks` が決める。
 */

import TimelineHoverBand from "@/components/contemporary-series/TimelineHoverBand";
import CrossFade from "@/components/motion/CrossFade";
import { listYearTicks } from "@/lib/map/timeline-bar";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type TimelineGridProps = {
  /** 期間を左端から右端までに当てるシリーズ。 */
  selectedSeries: TimedSeries;
  /** 帯で示す期間で、示さなければ null。 */
  hoveredRange: SeriesTimeRange | null;
};

/**
 * `position` を持つ親の全体に、`selectedSeries` の期間の目盛りの縦線と `hoveredRange` の帯を重ねる。
 * `selectedSeries` が変わると、縦線を前後で重ねて入れ替え、前の期間で描いた帯はすぐに消す。
 */
export default function TimelineGrid({
  selectedSeries,
  hoveredRange,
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
      {/* 帯は、目盛りとの間の余白（0.125rem）を空けて選択中のカードの上端から始め、カードの丸い角からはみ出さないよう、同じ丸みの枠で切り抜く。 */}
      <div className="absolute inset-x-0 top-0.5 bottom-0 overflow-hidden rounded-t-lg">
        <TimelineHoverBand key={id} range={hoveredRange} frame={frame} />
      </div>
    </div>
  );
}
