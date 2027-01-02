/**
 * 同じ時代のシリーズ 1 件を、期間の横棒の付いた選択のボタンとして描く部品を置く。
 * 並べる順は持たず、`ContemporarySeriesList` が持つ。
 */

import ContemporarySeriesTags from "@/components/contemporary-series/ContemporarySeriesTags";
import TimelineBar from "@/components/contemporary-series/TimelineBar";
import SeriesPlace from "@/components/series/SeriesPlace";
import SeriesSelectButton from "@/components/series/SeriesSelectButton";
import { formatShortTimeRange } from "@/lib/format";
import {
  REGION_NONE,
  type SeriesTimeRange,
  type TimedSeries,
} from "@/lib/schema/series";

type ContemporarySeriesItemProps = {
  series: TimedSeries;
  /** 代表点の事物の地名で、位置なしのシリーズは null。 */
  placeName: string | null;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
};

/**
 * 上端に横棒、その下に題名、年代と場所の行、タグの行を並べ、右端の上下の中央に山形を置く。
 * 押すと `onSelect` を呼ぶ。
 *
 * 年代を行どうしで見比べられるようカードの高さを揃え、幅に収まらない地名は末尾を省略し、タグは一部を数にまとめる。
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
        <span className="block pr-9 pl-3.5 text-[0.6875rem] text-ink-muted">
          <span className="flex h-5 items-center gap-1.5">
            <span className="flex-none font-medium whitespace-nowrap tabular-nums">
              {formatShortTimeRange(series.timeRange)}
            </span>
            {(series.region !== REGION_NONE || placeName !== null) && (
              <>
                <span aria-hidden="true" className="flex-none text-ink/35">
                  ·
                </span>
                <SeriesPlace
                  series={series}
                  name={placeName}
                  inheritsTextStyle={true}
                />
              </>
            )}
          </span>
          <ContemporarySeriesTags tags={series.tags} />
        </span>
      </span>
    </SeriesSelectButton>
  );
}
