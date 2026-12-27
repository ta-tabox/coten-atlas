/**
 * 年表の 1 行として、シリーズの期間の細い横棒と、その下の題名を描く部品を置く。
 * 押せる行にするかと年代の文字は持たず、使う側が持つ。
 */

import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";
import { getBarSpan } from "@/lib/series/timeline-bar";

type TimelineBarProps = {
  series: TimedSeries;
  /** 行の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
};

/**
 * `series` の期間を、`frame` を横幅いっぱいに取った行の上端の横棒にし、その下に題名を左寄せで置く。
 * 題名の右には、使う側が山形を置く余白を空ける。
 * マウスを載せた行の横棒は太くし、`group/rows` を持つ祖先の中のほかの行の横棒は薄くする。
 *
 * 使う側は、横幅を年の目盛りと揃え、枠の線の分だけ狭めない。
 *
 * ボタンの中にも置けるよう、要素はすべて `span` にする。
 */
export default function TimelineBar({ series, frame }: TimelineBarProps) {
  const { left, width } = getBarSpan(series.timeRange, frame);

  return (
    <span className="relative block overflow-hidden">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-fill"
      />
      <span
        aria-hidden="true"
        data-timeline-bar
        // 長い枠の右端に短く重なるだけの横棒も見えるよう、最小の幅の分を右端から空ける。
        style={{
          left: `min(${left * 100}%, 100% - 0.125rem)`,
          width: `${width * 100}%`,
        }}
        className="absolute top-0 h-1 min-w-0.5 bg-bar-overlap group-hover:h-1.25 group-hover/rows:in-[button:not(:hover)]:opacity-45"
      />
      <span
        data-timeline-title
        className="block truncate pt-2.5 pr-9 pl-3.5 text-[0.9rem] leading-6 text-ink"
      >
        {series.title}
      </span>
    </span>
  );
}
