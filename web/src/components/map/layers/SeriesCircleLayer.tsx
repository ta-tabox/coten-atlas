"use client";

/**
 * シリーズの代表点を、濃い芯と、その下に敷く同じ色の淡い円の二重円で描く部品を置く。
 *
 * | 状態     | 描く事物                                       | 色                      |
 * | -------- | ---------------------------------------------- | ----------------------- |
 * | 選択なし | era の窓と重なる事物                           | 窓との重なりで 3 段の色 |
 * | 選択中   | 選択中のシリーズと年が重なる、ほかのシリーズの事物 | 窓との重なりで 3 段の色 |
 *
 * 選択中のシリーズの事物は描かず、クラスターの上の `SelectedSeriesCircleLayer` が描く。
 *
 * source は持たず、`<Layer>` へ `SERIES_SOURCE_ID` を渡して、親の `SeriesLayers` の `<Source>` が載せた事物を描く。
 */

import { Layer } from "react-map-gl/maplibre";
import { LAYER_ORDER_BOUNDARIES } from "@/lib/map/layers/layer-order";
import {
  getUnderlayLayer,
  getUnselectedCircleLayer,
  type LocusColor,
} from "@/lib/map/layers/series-circle";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";

type SeriesCircleLayerProps = {
  /** 描く事物と色で、`@/lib/map/layers/series-circle` の `getLocusColors` が返した値を渡す。 */
  locusColors: readonly LocusColor[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
};

/** 事物と色（`locusColors`）のうち、選択中のシリーズ（`selectedSeriesId`）以外の事物を、芯と淡い円の二重円で描く。 */
export default function SeriesCircleLayer({
  locusColors,
  selectedSeriesId,
}: SeriesCircleLayerProps) {
  const layer = getUnselectedCircleLayer({ locusColors, selectedSeriesId });

  // 淡い円を先に置き、芯をその上に描く。
  return (
    <>
      <Layer
        {...getUnderlayLayer(layer)}
        source={SERIES_SOURCE_ID}
        beforeId={LAYER_ORDER_BOUNDARIES.unselectedTop.id}
      />
      <Layer
        {...layer}
        source={SERIES_SOURCE_ID}
        beforeId={LAYER_ORDER_BOUNDARIES.unselectedTop.id}
      />
    </>
  );
}
