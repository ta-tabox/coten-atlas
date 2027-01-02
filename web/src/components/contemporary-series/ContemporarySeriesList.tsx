"use client";

/**
 * 同じ時代のシリーズの全件を、期間の横棒の付いた行で並べる部品を置く。
 * どのシリーズを並べるかは決めず、`@/lib/series/contemporary-series` の `getContemporarySeries` が選んだ結果を受け取る。
 * 並べる順を選ぶ操作は持たず、`SeriesOrderToggle` が持つ。
 */

import ContemporarySeriesItem from "@/components/contemporary-series/ContemporarySeriesItem";
import ReorderList from "@/components/motion/reorder/ReorderList";
import ReorderListItem from "@/components/motion/reorder/ReorderListItem";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesListProps = {
  /** 重なりの割合の大きい順に並べた、同じ時代のシリーズ。 */
  contemporarySeries: readonly TimedSeries[];
  /** シリーズの id ごとの代表点の地名で、位置なしのシリーズの値は null。 */
  contemporaryPlaceNames: ReadonlyMap<string, string | null>;
  /** 始まりの年の古い順に並べるか。 */
  isByStartYear: boolean;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
  /** マウスを載せた行のシリーズの期間を渡し、マウスが行の並びから離れると null を渡す。 */
  onHoverChange: (range: SeriesTimeRange | null) => void;
};

/**
 * `contemporarySeries` を、`isByStartYear` なら始まりの年の古い順に、そうでなければ渡された順（年代が近い順）に並べる。
 */
export default function ContemporarySeriesList({
  contemporarySeries,
  contemporaryPlaceNames,
  isByStartYear,
  frame,
  onSelect,
  onHoverChange,
}: ContemporarySeriesListProps) {
  const orderedSeries = isByStartYear
    ? contemporarySeries.toSorted(
        (a, b) => a.timeRange.start - b.timeRange.start,
      )
    : contemporarySeries;

  return (
    <ReorderList
      data-appear-on-select
      aria-label="同じ時代のシリーズ"
      // 行の間のすき間を通るたびに外れないよう、離れたことは行でなく並びで受ける。
      onPointerLeave={() => onHoverChange(null)}
      className="group/rows flex flex-col gap-1.5"
    >
      {orderedSeries.map((series) => (
        <ReorderListItem
          key={series.id}
          itemKey={series.id}
          data-timeline-row
          // タッチでは指を離した後も載ったままになるので、マウスだけを受ける。
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") {
              onHoverChange(series.timeRange);
            }
          }}
          // 上端に留まる要素の下に隠れ始めた行は、途中で切れて見えないよう薄くする。
          className="timeline-clip-fade"
        >
          <ContemporarySeriesItem
            series={series}
            placeName={contemporaryPlaceNames.get(series.id) ?? null}
            frame={frame}
            onSelect={onSelect}
          />
        </ReorderListItem>
      ))}
    </ReorderList>
  );
}
