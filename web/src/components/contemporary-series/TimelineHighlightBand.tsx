/**
 * 年表の行にマウスを載せているか、キーボードで行を選んでいる間、その行のシリーズの期間を示す縦の色の帯を描く部品を置く。
 * どの行を指しているかは持たず、使う側が期間を渡す。
 */

import { useState } from "react";
import type { SeriesTimeRange } from "@/lib/schema/series";
import { getBarSpan } from "@/lib/series/timeline-bar";

/** 帯が細くて見失いやすいので色を濃くする、枠に対する幅（0..1）の上限。 */
const NARROW_WIDTH = 0.06;

type TimelineHighlightBandProps = {
  /** 指している行のシリーズの期間で、どの行も指していなければ null。 */
  range: SeriesTimeRange | null;
  /** 帯を置く要素の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
};

/**
 * `range` の期間の帯を、置いた要素の上端から下端まで描き、`range` が null に変わると、最後の期間の位置で薄くして消す。
 * 一度も `range` を受け取っていなければ何も描かない。
 */
export default function TimelineHighlightBand({
  range,
  frame,
}: TimelineHighlightBandProps) {
  const [lastRange, setLastRange] = useState(range);

  if (range !== null && range !== lastRange) {
    setLastRange(range);
  }

  if (lastRange === null) {
    return null;
  }

  const { left, width } = getBarSpan(lastRange, frame);

  return (
    <div
      aria-hidden="true"
      data-testid="timeline-highlight-band"
      data-visible={range !== null}
      data-narrow={width < NARROW_WIDTH}
      // 枠の右端に短く重なるだけの帯も見えるよう、最小の幅の分を右端から空ける。
      style={{
        left: `min(${left * 100}%, 100% - 0.375rem)`,
        width: `${width * 100}%`,
      }}
      className="timeline-highlight-band"
    />
  );
}
