"use client";

/**
 * シリーズの代表点を、不透明な芯と、その下に敷く芯と同じ色の半透明の暈の二重円で描く部品を置く。
 *
 * | 状態     | 描く事物                                   | 色                                         |
 * | -------- | ------------------------------------------ | ------------------------------------------ |
 * | 選択なし | era の窓と重なる事物                       | 窓との重なりで 3 段の色                    |
 * | 選択中   | 選択中のシリーズと、年が重なるシリーズの事物 | 選択中のシリーズは選択の色、ほかは 3 段の色 |
 *
 * source は持たず、`<Layer>` へ `SERIES_SOURCE_ID` を渡して、親の `SeriesLayers` の `<Source>` が載せた事物を描く。
 */

import { Layer } from "react-map-gl/maplibre";
import type { CurrentWindow } from "@/lib/era/window";
import {
  selectionCircleLayerIn,
  underlayLayerOf,
} from "@/lib/map/layers/series-circle";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

type SeriesCircleLayerProps = {
  loci: MapLocusCollection;
  /** 円の色の段を決める、era スライダーのカレントウィンドウ。 */
  currentWindow: CurrentWindow;
  /**
   * 選択モードで描く事物を決める起点のシリーズ。
   * 選択が無ければ null。
   */
  selectedSeries: Series | null;
  contemporarySeries: readonly Series[];
};

/** 事物（`loci`）を、選択の有無（`selectedSeries`）に応じて冒頭の表のとおりに芯と暈の二重円で描く。 */
export default function SeriesCircleLayer({
  loci,
  currentWindow,
  selectedSeries,
  contemporarySeries,
}: SeriesCircleLayerProps) {
  const layer = selectionCircleLayerIn({
    currentWindow,
    loci,
    selectedSeries,
    contemporarySeries,
  });

  // 暈を先に置き、芯を暈の上に描く。
  return (
    <>
      <Layer {...underlayLayerOf(layer)} source={SERIES_SOURCE_ID} />
      <Layer {...layer} source={SERIES_SOURCE_ID} />
    </>
  );
}
