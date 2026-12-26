/**
 * 詳細カードの年代を文字で描く部品を置く。
 * 行の並びと区切りは持たず、使う側が持つ。
 */

import { formatApproximateTimeRange } from "@/lib/format";
import type { ApproximateYear, SeriesTimeRange } from "@/lib/schema/series";

type SeriesPeriodProps = {
  timeRange: SeriesTimeRange;
  /** 年に「頃」を付ける端の名前で、無ければ空の配列。 */
  approximateYears: readonly ApproximateYear[];
};

/** `timeRange` を「前900年〜前200年」「1162年頃〜1227年」の形の年代にして描く。 */
export default function SeriesPeriod({
  timeRange,
  approximateYears,
}: SeriesPeriodProps) {
  return <span>{formatApproximateTimeRange(timeRange, approximateYears)}</span>;
}
