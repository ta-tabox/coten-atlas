/**
 * 地図の代表点にマウスがホバーしたときに出す、シリーズのタイトルと年代を描く。
 * 押せる要素を持たず、選択も保持しない。
 * 地・余白・文字の大きさは持たず、`TooltipBubble` が持つ。
 */

import TooltipBubble from "@/components/tooltip/TooltipBubble";
import { formatTimeRangeWithoutUnit } from "@/lib/format";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesTooltipProps = {
  series: Series[];
};

/**
 * `series` のタイトルと年代を縦に並べる。
 * 年を持たないシリーズは年代の行を出さない。
 */
export default function SeriesTooltip({ series }: SeriesTooltipProps) {
  return (
    <TooltipBubble>
      <ul role="tooltip" className="space-y-1 whitespace-nowrap">
        {series.map((item) => (
          <li key={item.id}>
            <span data-series-title className="block font-medium">
              {item.title}
            </span>
            {item.timeRange !== TIME_RANGE_UNTIMED && (
              <span className="block text-[0.6875rem] tabular-nums">
                {formatTimeRangeWithoutUnit(item.timeRange)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </TooltipBubble>
  );
}
