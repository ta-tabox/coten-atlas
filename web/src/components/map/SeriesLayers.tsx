"use client";

/**
 * シリーズの事物を、芯と淡い円と輪のレイヤで地図へ描く部品を置く。
 *
 * source と、地図上の見た目ごとのレイヤの部品（`@/components/map/layers/`）を並べるだけで、地図そのものは持たない。
 * 置く先は `MapCanvas` の子で、react-map-gl は親の地図を context から取得する。
 * `<Source>` が `source` の id を入れるのは直下の子だけなので、子の部品の中の `<Layer>` へは届かず、各部品が `SERIES_SOURCE_ID` を自分で渡す。
 *
 * 渡す形を組むのは `@/lib/map/loci` である。
 * ここは組み終わった値を source へ載せるだけで、シリーズを取得し直さない。
 */

import { Layer, Source } from "react-map-gl/maplibre";
import SelectedSeriesRingLayer from "@/components/map/layers/SelectedSeriesRingLayer";
import SeriesCircleLayer from "@/components/map/layers/SeriesCircleLayer";
import type { CurrentWindow } from "@/lib/era/window";
import { APPEAR_RING_LAYER } from "@/lib/map/layers/point-presence";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

type SeriesLayersProps = {
  loci: MapLocusCollection;
  /** 芯と淡い円の色の段を決める、era スライダーのカレントウィンドウ。 */
  currentWindow: CurrentWindow;
  /**
   * 輪で囲み、選択モードで描く事物を決める起点のシリーズ。
   * 選択が無ければ null。
   *
   * id でなくシリーズを受け取るのは、位置なしのシリーズやタグの絞り込みで外れたシリーズの年が `loci` から読めないため。
   */
  selectedSeries: Series | null;
  contemporarySeries: readonly Series[];
};

/**
 * `loci` を geojson の source へ載せ、`currentWindow` から色の段を決めた芯と淡い円のレイヤと、現れた点から外へ薄れる輪のレイヤと、`selectedSeries` の事物を囲む輪のレイヤを重ねて描く。
 * シリーズを選んでいる間の芯と淡い円のレイヤは、`selectedSeries` と `contemporarySeries` の事物だけを描く。
 *
 * 輪のレイヤを芯と淡い円のレイヤより後に置くので、輪はそれらの上に描かれる。
 */
export default function SeriesLayers({
  loci,
  currentWindow,
  selectedSeries,
  contemporarySeries,
}: SeriesLayersProps) {
  return (
    // 点が現れる・消える動きは事物の id で feature-state を設定するので、事物の `id` を feature の id にする。
    <Source id={SERIES_SOURCE_ID} type="geojson" data={loci} promoteId="id">
      <SeriesCircleLayer
        loci={loci}
        currentWindow={currentWindow}
        selectedSeries={selectedSeries}
        contemporarySeries={contemporarySeries}
      />
      <Layer {...APPEAR_RING_LAYER} source={SERIES_SOURCE_ID} />
      <SelectedSeriesRingLayer
        loci={loci}
        currentWindow={currentWindow}
        selectedSeriesId={selectedSeries?.id ?? null}
      />
    </Source>
  );
}
