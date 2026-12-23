/**
 * 「同じ時代」のタブの中身として、ズームした era スライダーの下に、同じ時代のシリーズの一覧か、無ければ前後で最も近いシリーズのカードを描く部品を置く。
 * どのシリーズが同じ時代か、前後で最も近いかは求めず、`getSeriesDetailValues` が求めた値を受け取る。
 */

import AdjacentSeriesCard from "@/components/contemporary-series/AdjacentSeriesCard";
import ContemporarySeriesList from "@/components/contemporary-series/ContemporarySeriesList";
import ZoomedEraSlider from "@/components/contemporary-series/ZoomedEraSlider";
import type {
  EraSliderValues,
  SeriesDetailValues,
} from "@/components/screen/layout-values";
import type { TimedSeries } from "@/lib/schema/series";

/** ズームした era スライダーの下段に出す、重なりの割合の大きいシリーズの数。 */
const ZOOMED_SERIES_COUNT = 4;

type ContemporarySeriesSectionProps = Pick<
  SeriesDetailValues,
  "contemporarySeries" | "adjacentSeries"
> &
  Pick<EraSliderValues, "eras" | "presentEnd"> & {
    selectedSeries: TimedSeries;
    onSelect: (seriesId: string) => void;
  };

/**
 * `contemporarySeries` の先頭の `ZOOMED_SERIES_COUNT` 件をズームした era スライダーの下段に出し、その下に全件を並べる。
 * `contemporarySeries` が空なら、全件の代わりに、無いことを知らせる文と `adjacentSeries` の前後 2 枚のカードを出す。
 */
export default function ContemporarySeriesSection({
  selectedSeries,
  contemporarySeries,
  adjacentSeries: { before, after },
  eras,
  presentEnd,
  onSelect,
}: ContemporarySeriesSectionProps) {
  const { start, end } = selectedSeries.timeRange;
  const zoomedSeries = contemporarySeries.slice(0, ZOOMED_SERIES_COUNT);

  return (
    <div className="flex flex-col gap-4 pt-3">
      <ZoomedEraSlider
        eras={eras}
        presentEnd={presentEnd}
        selectedSeries={selectedSeries}
        zoomedSeries={zoomedSeries}
      />

      {contemporarySeries.length > 0 ? (
        <ContemporarySeriesList
          contemporarySeries={contemporarySeries}
          zoomedSeries={zoomedSeries}
          frame={selectedSeries.timeRange}
          onSelect={onSelect}
        />
      ) : (
        <div>
          <p className="mb-2 text-[0.9rem] text-ink-muted">
            同じ時代のシリーズはありません。
          </p>
          <div className="grid grid-cols-2 gap-2 pb-1">
            <AdjacentSeriesCard
              heading="前の時代"
              adjacent={
                before && {
                  series: before,
                  distance: `${start - before.timeRange.end}年前`,
                }
              }
              onSelect={onSelect}
            />
            <AdjacentSeriesCard
              heading="後の時代"
              adjacent={
                after && {
                  series: after,
                  distance: `${after.timeRange.start - end}年後`,
                }
              }
              onSelect={onSelect}
            />
          </div>
        </div>
      )}
    </div>
  );
}
