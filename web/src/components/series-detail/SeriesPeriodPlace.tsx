/**
 * シリーズの年代と代表点の地名を、上下の 2 行に描く部品を置く。
 * 年代と地名のそれぞれの書き方は持たず、`SeriesPeriod` と `SeriesPlace` が持つ。
 */

import SeriesPeriod from "@/components/series-detail/SeriesPeriod";
import SeriesPlace from "@/components/series-detail/SeriesPlace";
import TimeRangeNote from "@/components/series-detail/TimeRangeNote";
import { type Series, TIME_RANGE_UNTIMED } from "@/lib/schema/series";

type SeriesPeriodPlaceProps = {
  series: Series;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
};

/**
 * `series` の年代と地名（`placeName`）を、地名が長くても並びが変わらないよう別の行に置き、年代の注釈を持つシリーズには、文を重ねて開くボタンを年代の直後に出す。
 * 年代と地名の片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 *
 * 開いた注釈は `series` が替わっても残るので、使う側はシリーズごとに違う `key` を渡して閉じた状態に戻す。
 */
export default function SeriesPeriodPlace({
  series,
  placeName,
}: SeriesPeriodPlaceProps) {
  if (series.timeRange === TIME_RANGE_UNTIMED && placeName === null) {
    return null;
  }

  return (
    <div className="mt-1 text-[0.85rem] text-ink-muted">
      {series.timeRange !== TIME_RANGE_UNTIMED && (
        <p className="flex items-center">
          <SeriesPeriod
            timeRange={series.timeRange}
            approximateYears={series.approximateYears ?? []}
          />
          {series.timeRangeNote !== undefined && (
            <TimeRangeNote note={series.timeRangeNote} />
          )}
        </p>
      )}
      {placeName !== null && (
        <p>
          <SeriesPlace
            name={placeName}
            anchorNote={series.anchorNote ?? null}
          />
        </p>
      )}
    </div>
  );
}
