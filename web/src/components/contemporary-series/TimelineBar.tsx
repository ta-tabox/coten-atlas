/**
 * 年表の 1 行として、シリーズの期間の横棒と題名を重ねて描く部品を置く。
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
 * `series` の期間を、`frame` を横幅いっぱいに取った行の中の横棒にし、その上に題名を左寄せで重ねる。
 * 選択中なら、横棒を選択の色に、題名を太字にする。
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
    <span className="relative block overflow-hidden rounded-xs bg-ink/5">
      <span
        aria-hidden="true"
        data-timeline-bar
        // 長い枠の右端に短く重なるだけの横棒も見えるよう、最小の幅の分を右端から空ける。
        style={{
          left: `min(${left * 100}%, 100% - 0.125rem)`,
          width: `${width * 100}%`,
        }}
        className={`absolute inset-y-0 min-w-0.5 ${isSelected ? "bg-selected/25" : "bg-point/30"}`}
      />
      <span
        data-timeline-title
        className={`relative block truncate px-1.5 text-[0.8125rem] leading-6 ${isSelected ? "font-bold text-heading" : "text-ink"}`}
      >
        {series.title}
      </span>
    </span>
  );
}
