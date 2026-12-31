/**
 * シリーズの年代と場所を、上下の 2 行に描く部品を置く。
 * 年代と場所のそれぞれの書き方は持たず、`SeriesPeriod` と `SeriesPlace` が持つ。
 */

import SeriesPeriod from "@/components/series-detail/SeriesPeriod";
import SeriesPlace from "@/components/series-detail/SeriesPlace";
import TimeRangeNote from "@/components/series-detail/TimeRangeNote";
import {
  REGION_NONE,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

type SeriesPeriodPlaceProps = {
  series: Series;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
};

/**
 * `series` の年代を上に、地域と地名（`placeName`）を下に置き、年代の注釈を持つシリーズには、文を重ねて開くボタンを年代の直後に出す。
 * 時期なしのシリーズは年代の行を、地域も地名も無いシリーズは場所の行を出さない。
 *
 * 開いた注釈は `series` が替わっても残るので、使う側はシリーズごとに違う `key` を渡して閉じた状態に戻す。
 */
export default function SeriesPeriodPlace({
  series,
  placeName,
}: SeriesPeriodPlaceProps) {
  const region = series.region === REGION_NONE ? null : series.region;

  return (
    <div className="mt-1 text-[0.85rem] text-ink-muted">
      {series.timeRange !== TIME_RANGE_UNTIMED && (
        // 注釈のボタンの有無でシートの最も低い段の高さが変わらないよう、行の高さを決め、行より高いボタンは上下へはみ出させる。
        <p className="flex h-7.5 items-center">
          <SeriesPeriod
            timeRange={series.timeRange}
            approximateYears={series.approximateYears ?? []}
          />
          {series.timeRangeNote !== undefined && (
            <TimeRangeNote note={series.timeRangeNote} />
          )}
        </p>
      )}
      <SeriesPlace
        region={region}
        name={placeName}
        anchorNote={series.anchorNote ?? null}
      />
    </div>
  );
}
