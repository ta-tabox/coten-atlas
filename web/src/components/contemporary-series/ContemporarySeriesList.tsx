"use client";

/**
 * 同じ時代のシリーズの全件を、期間の横棒の付いた行で並べる部品を置く。
 * どのシリーズを並べるかは決めず、`@/lib/map/contemporary-series` の `getContemporarySeries` が選んだ結果を受け取る。
 * 並べる順を選ぶ操作は持たず、`SeriesOrderToggle` が持つ。
 */

import ContemporarySeriesItem from "@/components/contemporary-series/ContemporarySeriesItem";
import { useReorderMotion } from "@/components/motion/use-reorder-motion";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesListProps = {
  /** 重なりの割合の大きい順に並べた、同じ時代のシリーズ。 */
  contemporarySeries: readonly TimedSeries[];
  /** 始まりの年の古い順に並べるか。 */
  isByStartYear: boolean;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
  /** マウスを載せた行のシリーズを渡し、マウスが行の並びから離れると null を渡す。 */
  onHoverChange: (series: TimedSeries | null) => void;
};

/**
 * `contemporarySeries` を、`isByStartYear` なら始まりの年の古い順に、そうでなければ渡された順（年代が近い順）に並べる。
 */
export default function ContemporarySeriesList({
  contemporarySeries,
  isByStartYear,
  frame,
  onSelect,
  onHoverChange,
}: ContemporarySeriesListProps) {
  const listRef = useReorderMotion<HTMLUListElement>();

  const orderedSeries = isByStartYear
    ? contemporarySeries.toSorted(
        (a, b) => a.timeRange.start - b.timeRange.start,
      )
    : contemporarySeries;

  return (
    <div>
      <ul
        ref={listRef}
        aria-label="同じ時代のシリーズ"
        // 行の間のすき間を通るたびに外れないよう、離れたことは行でなく並びで受ける。
        onPointerLeave={() => onHoverChange(null)}
        className="group/rows flex flex-col gap-1.5"
      >
        {orderedSeries.map((series) => (
          <li
            key={series.id}
            data-reorder-key={series.id}
            data-timeline-row
            // タッチでは指を離した後も載ったままになるので、マウスだけを受ける。
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                onHoverChange(series);
              }
            }}
            // 上端に留まる横棒の下に隠れ始めた行は、次の行の横棒と紛れないよう薄くする。
            className="transition-opacity duration-140 data-clipping:opacity-18 motion-reduce:transition-none"
          >
            <ContemporarySeriesItem
              series={series}
              frame={frame}
              onSelect={onSelect}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
