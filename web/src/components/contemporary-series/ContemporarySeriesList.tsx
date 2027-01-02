"use client";

/**
 * 同じ時代のシリーズの全件を、期間の横棒の付いた行で並べる部品を置く。
 * どのシリーズを並べるかは決めず、`@/lib/series/contemporary-series` の `getContemporarySeries` が選んだ結果を受け取る。
 * 並べる順を選ぶ操作は持たず、`SeriesOrderToggle` が持つ。
 */

import { useEffect } from "react";
import ContemporarySeriesItem from "@/components/contemporary-series/ContemporarySeriesItem";
import ReorderList from "@/components/motion/reorder/ReorderList";
import ReorderListItem from "@/components/motion/reorder/ReorderListItem";
import { readHasMouse } from "@/components/screen/mouse";
import { useSeriesHighlight } from "@/components/series-highlight/use-series-highlight";
import type { SeriesTimeRange } from "@/lib/schema/series";
import type { ContemporarySeries } from "@/lib/series/contemporary-series";

type ContemporarySeriesListProps = {
  /** 重なりの割合の大きい順に並べた、同じ時代のシリーズ。 */
  contemporarySeries: readonly ContemporarySeries[];
  /** 始まりの年の古い順に並べるか。 */
  isByStartYear: boolean;
  /** 横棒の左端から右端までに当たる年の範囲。 */
  frame: SeriesTimeRange;
  onSelect: (seriesId: string) => void;
};

/**
 * `contemporarySeries` を、`isByStartYear` なら始まりの年の古い順に、そうでなければ渡された順（年代が近い順）に並べる。
 */
export default function ContemporarySeriesList({
  contemporarySeries,
  isByStartYear,
  frame,
  onSelect,
}: ContemporarySeriesListProps) {
  const { setHighlightedSeriesId } = useSeriesHighlight();

  // 行を押すと選択が移って並びがアンマウントされ、`onPointerLeave` も `onBlur` も呼ばれないので、アンマウントするときにも指しているシリーズを `null` に戻す。
  useEffect(() => () => setHighlightedSeriesId(null), [setHighlightedSeriesId]);

  const orderedSeries = isByStartYear
    ? contemporarySeries.toSorted(
        (a, b) => a.series.timeRange.start - b.series.timeRange.start,
      )
    : contemporarySeries;

  return (
    <ReorderList
      data-appear-on-select
      aria-label="同じ時代のシリーズ"
      // 行の間のすき間を通るたびに外れないよう、離れたことは行でなく並びで受ける。
      onPointerLeave={() => setHighlightedSeriesId(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHighlightedSeriesId(null);
        }
      }}
      className="group/rows flex flex-col gap-1.5"
    >
      {orderedSeries.map(({ series, placeName }) => (
        <ReorderListItem
          key={series.id}
          itemKey={series.id}
          data-timeline-row
          // タッチでは指を離した後も載ったままになるので、マウスだけを受ける。
          // タップの後に、ブラウザがマウスの動きも送ることがあるので、マウスを持たない端末では受けない。
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse" && readHasMouse()) {
              setHighlightedSeriesId(series.id);
            }
          }}
          // マウスや指で押した行にもフォーカスは移るので、ブラウザがフォーカスの線を出すときだけを受ける。
          onFocus={(event) => {
            if (event.target.matches(":focus-visible")) {
              setHighlightedSeriesId(series.id);
            }
          }}
          // 上端に留まる要素の下に隠れ始めた行は、途中で切れて見えないよう薄くする。
          className="timeline-clip-fade"
        >
          <ContemporarySeriesItem
            series={series}
            placeName={placeName}
            frame={frame}
            onSelect={onSelect}
          />
        </ReorderListItem>
      ))}
    </ReorderList>
  );
}
