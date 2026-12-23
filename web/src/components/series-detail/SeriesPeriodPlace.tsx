/**
 * シリーズの年代と代表点の地名を、縦線で区切った 1 行で描く部品を置く。
 * 年代と地名のそれぞれの書き方は持たず、`SeriesPeriod` と `SeriesPlace` が持つ。
 */

import SeriesPeriod from "@/components/series-detail/SeriesPeriod";
import SeriesPlace from "@/components/series-detail/SeriesPlace";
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
 * `series` の年代と地名（`placeName`）を並べる。
 * 片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 */
export default function SeriesPeriodPlace({
  series,
  placeName,
}: SeriesPeriodPlaceProps) {
  if (series.timeRange === TIME_RANGE_UNTIMED && placeName === null) {
    return null;
  }

  // 年代と地名の間の縦線は、後ろの要素の ::before が持つ。
  // 幅に収まらなければ、縦線を地名の先頭に付けたまま折り返す。
  return (
    <p className="mt-1 flex flex-wrap text-[0.85rem] text-ink-muted [&>*+*]:before:content-['｜']">
      {series.timeRange !== TIME_RANGE_UNTIMED && (
        <SeriesPeriod timeRange={series.timeRange} />
      )}
      {placeName !== null && <SeriesPlace name={placeName} />}
    </p>
  );
}
