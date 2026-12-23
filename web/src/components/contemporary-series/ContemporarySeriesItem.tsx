/**
 * 同じ時代のシリーズ 1 件を、期間の横棒の付いた選択のボタンとして描く部品を置く。
 * 並べる順は持たず、`ContemporarySeriesList` が持つ。
 */

import TimelineBar from "@/components/contemporary-series/TimelineBar";
import SeriesSelectButton from "@/components/shared/SeriesSelectButton";
import { formatTimeRange } from "@/lib/format";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesItemProps = {
  series: TimedSeries;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  /** ズームした era スライダーの下段にも出ているシリーズか。 */
  isInZoomedSlider: boolean;
  onSelect: (seriesId: string) => void;
};

/**
 * 1 行目に題名を重ねた横棒、2 行目に年代を並べ、右端に山形を出す。
 * `isInZoomedSlider` なら、行の背景に色を付ける。
 * 押すと `onSelect` を呼ぶ。
 */
export default function ContemporarySeriesItem({
  series,
  frame,
  isInZoomedSlider,
  onSelect,
}: ContemporarySeriesItemProps) {
  return (
    <SeriesSelectButton
      seriesId={series.id}
      onSelect={onSelect}
      className={`block py-2 pr-9 pl-3 ${isInZoomedSlider ? "bg-rule/40" : "bg-paper"}`}
    >
      <TimelineBar series={series} frame={frame} isSelected={false} />
      <span className="block px-1.5 text-[0.75rem] text-ink-muted tabular-nums">
        {formatTimeRange(series.timeRange)}
      </span>
      {isInZoomedSlider && (
        <span className="sr-only">重なりの大きいシリーズ</span>
      )}
    </SeriesSelectButton>
  );
}
