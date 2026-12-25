/**
 * 同じ時代のシリーズ 1 件を、期間の横棒の付いた選択のボタンとして描く部品を置く。
 * 並べる順は持たず、`ContemporarySeriesList` が持つ。
 */

import TimelineBar from "@/components/contemporary-series/TimelineBar";
import SeriesSelectButton from "@/components/series/SeriesSelectButton";
import { formatTimeRange } from "@/lib/format";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesItemProps = {
  series: TimedSeries;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
};

/**
 * 上端に横棒、その下に題名、その下に年代を並べ、右端の上下の中央に山形を置く。
 * 押すと `onSelect` を呼ぶ。
 *
 * 地をわずかに透かし、行の後ろの年の縦線と、マウスを載せた行の期間の帯（`TimelineHoverBand`）を見せる。
 * マウスを載せた行は、帯に重ねても目立つよう、透けない地にする。
 */
export default function ContemporarySeriesItem({
  series,
  frame,
  onSelect,
}: ContemporarySeriesItemProps) {
  return (
    <SeriesSelectButton
      seriesId={series.id}
      onSelect={onSelect}
      // キーボードで移ったときに、上端に留まる要素の下へ行が隠れない余白を取る。
      className="block scroll-mt-[calc(var(--sticky-top,0rem)+var(--timeline-row-top))] bg-paper/86 pb-2 hover:border-bar-overlap/55 hover:bg-paper hover:shadow-bar-overlap"
      chevronPosition="top-1/2 right-3 -translate-y-1/2"
    >
      {/* 横棒の両端を目盛りと揃えるため、ボタンの枠の線の分だけ左右へ広げる。 */}
      <span className="-mx-px block">
        <TimelineBar series={series} frame={frame} />
        <span className="block pr-9 pl-3.5 text-[0.75rem] leading-5 text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
      </span>
    </SeriesSelectButton>
  );
}
