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
      // キーボードで移ったときに、上端に留まるタブ・目盛り・横棒の下へ行が隠れない余白を取る。
      className="block min-h-11 scroll-mt-[calc(var(--sticky-top,0rem)+2rem)] pb-1.25"
      chevronPosition="top-1/2 right-2.5 -translate-y-1/2"
    >
      {/* 横棒の両端を目盛りと揃えるため、ボタンの枠の線の分だけ左右へ広げる。 */}
      <span className="-mx-px block">
        <TimelineBar series={series} frame={frame} />
        <span className="block pt-0.25 pr-8 pl-1.5 text-[0.6875rem] leading-tight text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
      </span>
    </SeriesSelectButton>
  );
}
