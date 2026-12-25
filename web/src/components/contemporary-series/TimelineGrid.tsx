/**
 * 年表の行の後ろに敷く、年の縦線と、マウスを載せた行の期間の縦の帯を描く部品を置く。
 * 縦線を置く年は決めず、使う側が渡す。
 */

import TimelineHoverBand from "@/components/contemporary-series/TimelineHoverBand";
import CrossFade from "@/components/motion/CrossFade";
import type { YearTick } from "@/lib/map/timeline-bar";
import type { SeriesTimeRange } from "@/lib/schema/series";

type TimelineGridProps = {
  ticks: readonly YearTick[];
  /** 左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  /** 帯で示す期間で、示さなければ null。 */
  hoveredRange: SeriesTimeRange | null;
};

/**
 * `position` を持つ親の全体に、`ticks` の縦線と `hoveredRange` の帯を重ねる。
 * `frame` が変わると、縦線を前後で重ねて入れ替え、前の範囲で描いた帯はすぐに消す。
 */
export default function TimelineGrid({
  ticks,
  frame,
  hoveredRange,
}: TimelineGridProps) {
  const frameKey = `${frame.start}-${frame.end}`;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <CrossFade swapKey={frameKey}>
        {ticks.map(({ year, left }) => (
          <div
            key={year}
            style={{ left: `${left * 100}%` }}
            className="absolute inset-y-0 w-px bg-rule"
          />
        ))}
      </CrossFade>
      {/* 帯は、目盛りとの間の余白（0.125rem）を空けて選択中のカードの上端から始め、カードの丸い角からはみ出さないよう、同じ丸みの枠で切り抜く。 */}
      <div className="absolute inset-x-0 top-0.5 bottom-0 overflow-hidden rounded-t-lg">
        <TimelineHoverBand key={frameKey} range={hoveredRange} frame={frame} />
      </div>
    </div>
  );
}
