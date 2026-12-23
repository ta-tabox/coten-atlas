"use client";

/**
 * 同じ時代のシリーズの全件を、並べる順を切り替えるトグルの下に、期間の横棒の付いた行で並べる部品を置く。
 * どのシリーズを並べるかは決めず、`@/lib/map/contemporary-series` の `getContemporarySeries` が選んだ結果を受け取る。
 */

import { useState } from "react";
import ContemporarySeriesItem from "@/components/contemporary-series/ContemporarySeriesItem";
import { useReorderMotion } from "@/components/motion/use-reorder-motion";
import ToggleButton from "@/components/shared/ToggleButton";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesListProps = {
  /** 重なりの割合の大きい順に並べた、同じ時代のシリーズ。 */
  contemporarySeries: readonly TimedSeries[];
  /** `contemporarySeries` のうち、ズームした era スライダーの下段にも出ているシリーズ。 */
  zoomedSeries: readonly TimedSeries[];
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
};

/**
 * `contemporarySeries` を、最初は渡された順（重なり順）に、「年代順」を押すと始まりの年の古い順に並べる。
 * `zoomedSeries` の行には、背景に色を付ける。
 */
export default function ContemporarySeriesList({
  contemporarySeries,
  zoomedSeries,
  frame,
  onSelect,
}: ContemporarySeriesListProps) {
  const [isByStartYear, setIsByStartYear] = useState(false);
  const listRef = useReorderMotion<HTMLUListElement>();

  const orderedSeries = isByStartYear
    ? contemporarySeries.toSorted(
        (a, b) => a.timeRange.start - b.timeRange.start,
      )
    : contemporarySeries;

  return (
    <div>
      <fieldset className="mb-2 flex w-fit rounded-control bg-ink/9 p-px font-body">
        <legend className="sr-only">並べる順</legend>
        <ToggleButton
          label="重なり順"
          count={null}
          isSelected={!isByStartYear}
          onPress={() => setIsByStartYear(false)}
        />
        <ToggleButton
          label="年代順"
          count={null}
          isSelected={isByStartYear}
          onPress={() => setIsByStartYear(true)}
        />
      </fieldset>

      <ul
        ref={listRef}
        aria-label="同じ時代のシリーズ"
        className="flex flex-col gap-1.5 pb-1"
      >
        {orderedSeries.map((series) => {
          const isInZoomedSlider = zoomedSeries.includes(series);

          return (
            <li
              key={series.id}
              data-reorder-key={series.id}
              data-in-zoomed-slider={isInZoomedSlider ? "true" : undefined}
            >
              <ContemporarySeriesItem
                series={series}
                frame={frame}
                isInZoomedSlider={isInZoomedSlider}
                onSelect={onSelect}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
