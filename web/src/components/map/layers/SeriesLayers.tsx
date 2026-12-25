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
import ClusterLayers from "@/components/map/layers/ClusterLayers";
import SelectedSeriesCircleLayer from "@/components/map/layers/SelectedSeriesCircleLayer";
import SelectedSeriesRingLayer from "@/components/map/layers/SelectedSeriesRingLayer";
import SeriesCircleLayer from "@/components/map/layers/SeriesCircleLayer";
import type { CurrentWindow } from "@/lib/era/window";
import type { LocusCluster } from "@/lib/map/clusters";
import { LAYER_ORDER_BOUNDARIES } from "@/lib/map/layers/layer-order";
import { APPEAR_RING_LAYER } from "@/lib/map/layers/point-presence";
import type { LocusColor } from "@/lib/map/layers/series-circle";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

type SeriesLayersProps = {
  loci: MapLocusCollection;
  /** era スライダーのカレントウィンドウで、選択中のシリーズの事物のうち、ウィンドウと重なるものだけを選択中として示す。 */
  currentWindow: CurrentWindow;
  /**
   * 選択中のシリーズ。
   * 選択が無ければ null。
   *
   * id でなくシリーズを受け取るのは、位置なしのシリーズの年が `loci` から読めないため。
   */
  selectedSeries: Series | null;
  /** 地図に描く事物と、各事物の濃さの段か選択中かを表す色で、`@/lib/map/layers/series-circle` の `getLocusColors` が返した値を渡す。 */
  locusColors: readonly LocusColor[];
  /** 単独の点でなく二重円と件数で描く、重なった代表点のクラスター。 */
  clusters: readonly LocusCluster[];
};

/**
 * `loci` を geojson の source へ載せ、`locusColors` の事物をその色で描く芯と淡い円のレイヤと、現れた点から外へ薄れる輪のレイヤを重ねて描く。
 * その上にクラスターを、さらに上に選択中のシリーズの事物の重ね描きと、`selectedSeries` の事物を囲む輪を描く。
 *
 * 選択中の点を最も上に置くので、選択中の点はクラスターの円に隠れず、選択中でない点はクラスターの円に隠れる。
 */
export default function SeriesLayers({
  loci,
  currentWindow,
  selectedSeries,
  locusColors,
  clusters,
}: SeriesLayersProps) {
  const selectedSeriesId = selectedSeries?.id ?? null;

  return (
    <>
      {/* ほかのレイヤが `beforeId` で指すので、どのレイヤよりも先に置く。 */}
      <Layer {...LAYER_ORDER_BOUNDARIES.unselectedTop} />
      <Layer {...LAYER_ORDER_BOUNDARIES.clusterTop} />

      {/* 点が現れる・消える動きは事物の id で feature-state を設定するので、事物の `id` を feature の id にする。 */}
      <Source id={SERIES_SOURCE_ID} type="geojson" data={loci} promoteId="id">
        <SeriesCircleLayer
          locusColors={locusColors}
          selectedSeriesId={selectedSeriesId}
        />
        <Layer
          {...APPEAR_RING_LAYER}
          source={SERIES_SOURCE_ID}
          beforeId={LAYER_ORDER_BOUNDARIES.unselectedTop.id}
        />
      </Source>
      <ClusterLayers clusters={clusters} />
      <SelectedSeriesCircleLayer
        locusColors={locusColors}
        selectedSeriesId={selectedSeriesId}
      />
      <SelectedSeriesRingLayer
        loci={loci}
        currentWindow={currentWindow}
        selectedSeriesId={selectedSeriesId}
      />
    </>
  );
}
