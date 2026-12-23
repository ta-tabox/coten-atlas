/**
 * 年表の 1 行として、シリーズの期間の細い横棒と、その下の題名を描く部品を置く。
 * 押せる行にするかと年代の文字は持たず、使う側が持つ。
 */

import { getBarSpan } from "@/lib/map/timeline-bar";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type TimelineBarProps = {
  series: TimedSeries;
  /** 行の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  isSelected: boolean;
};

/**
 * `series` の期間を、`frame` を横幅いっぱいに取った行の上端の横棒にし、その下に題名を左寄せで置く。
 * 選択中なら、横棒を選択の色に、題名を太字にする。
 *
 * 使う側は、横幅を年の目盛りと揃え、枠の線の分だけ狭めない。
 *
 * ボタンの中にも置けるよう、要素はすべて `span` にする。
 */
export default function TimelineBar({
  series,
  frame,
  isSelected,
}: TimelineBarProps) {
  const { left, width } = getBarSpan(series.timeRange, frame);

  return (
    <span className="relative block overflow-hidden">
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${isSelected ? "bg-selected-range" : "bg-fill"}`}
      />
      <span
        aria-hidden="true"
        data-timeline-bar
        // 長い枠の右端に短く重なるだけの横棒も見えるよう、最小の幅の分を右端から空ける。
        style={{
          left: `min(${left * 100}%, 100% - 0.125rem)`,
          width: `${width * 100}%`,
        }}
        className={`absolute top-0 h-1 min-w-0.5 ${isSelected ? "bg-selected" : "bg-bar-overlap"}`}
      />
      <span
        data-timeline-title
        className={`block truncate pt-1.75 pl-1.5 text-[0.8125rem] leading-5 ${isSelected ? "pr-1.5 pb-1 font-bold text-heading" : "pr-8 pb-0.75 font-medium text-ink"}`}
      >
        {series.title}
      </span>
    </span>
  );
}
