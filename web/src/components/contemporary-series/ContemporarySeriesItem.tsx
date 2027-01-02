/**
 * 同じ時代のシリーズ 1 件を、期間の横棒の付いた選択のボタンとして描く部品を置く。
 * 並べる順は持たず、`ContemporarySeriesList` が持つ。
 */

import { Fragment } from "react";
import TimelineBar from "@/components/contemporary-series/TimelineBar";
import SeriesPlace from "@/components/series/SeriesPlace";
import SeriesSelectButton from "@/components/series/SeriesSelectButton";
import SeriesTag from "@/components/series/SeriesTag";
import { formatTimeRange } from "@/lib/format";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesItemProps = {
  series: TimedSeries;
  /** 代表点の事物の地名で、位置なしのシリーズは null。 */
  placeName: string | null;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
};

/**
 * 上端に横棒、その下に題名、年代の行、場所の行、タグの行を並べ、右端の上下の中央に山形を置く。
 * 押すと `onSelect` を呼ぶ。
 *
 * 年代を行どうしで見比べられるようカードの高さを揃え、幅に収まらない地名は末尾を省略し、タグは折り返さない。
 *
 * 行の後ろの年の縦線と、マウスを載せた行の期間の帯（`TimelineHoverBand`）が見えるよう地をわずかに透かし、マウスを載せた行は帯に重ねても目立つ透けない地にする。
 */
export default function ContemporarySeriesItem({
  series,
  placeName,
  frame,
  onSelect,
}: ContemporarySeriesItemProps) {
  return (
    <SeriesSelectButton
      seriesId={series.id}
      onSelect={onSelect}
      // キーボードで移ったときに、上端に留まる要素の下へ行が隠れない余白を取る。
      className="block scroll-mt-[calc(var(--sticky-top,0rem)+var(--timeline-row-top))] bg-paper/86 pb-1.5 hover:border-bar-overlap/55 hover:bg-paper hover:shadow-bar-overlap"
      chevronPosition="top-1/2 right-3 -translate-y-1/2"
    >
      {/* 横棒の両端を目盛りと揃えるため、ボタンの枠の線の分だけ左右へ広げる。 */}
      <span className="-mx-px block">
        <TimelineBar series={series} frame={frame} />
        <span className="block pr-9 pl-3.5 text-[0.9rem] leading-5 font-semibold text-ink-muted tabular-nums">
          {formatTimeRange(series.timeRange)}
        </span>
        <span className="block pr-9 pl-3.5 text-[0.6875rem] leading-4 text-ink-muted">
          {/* 地域も地名も無いシリーズのカードが低くならないよう、行の高さを決める。 */}
          <span className="flex h-4 items-center">
            <SeriesPlace series={series} name={placeName} isCompact={true} />
          </span>
          <span
            data-series-tags
            className="flex h-4 items-center gap-2.5 overflow-hidden"
          >
            {series.tags.map((tag, index) => (
              // タグの間の空白は、読み上げで前後のタグが一語につながらないために置く。
              <Fragment key={tag}>
                {index > 0 && " "}
                <SeriesTag tag={tag} isCompact={true} />
              </Fragment>
            ))}
          </span>
        </span>
      </span>
    </SeriesSelectButton>
  );
}
