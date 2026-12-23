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
  onSelect: (seriesId: string) => void;
};

/**
 * 上端に横棒、その下に題名、最後の行に年代と右端の山形を並べる。
 * 押すと `onSelect` を呼ぶ。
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
      className="block min-h-11 pb-1.25"
      chevronPosition="right-1.5 bottom-1"
    >
      {/* 横棒の両端を目盛りと揃えるため、ボタンの枠の線の分だけ左右へ広げる。 */}
      <span className="-mx-px block">
        <TimelineBar series={series} frame={frame} isSelected={false} />
        <span className="block px-1.5 pt-0.25 text-[0.6875rem] leading-tight text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
      </span>
    </SeriesSelectButton>
  );
}
