"use client";

/**
 * シリーズの代表点を、現在窓から求めた濃さを不透明度にした円で描く部品を置く。
 * シリーズを選んでいる間は、選択中のシリーズと年が重なるシリーズの事物だけを、選択の無いときと別の色で描く。
 * source は持たず、`<Layer>` へ `SERIES_SOURCE_ID` を渡して、親の `SeriesLayers` の `<Source>` が載せた事物を描く。
 */

import { Layer } from "react-map-gl/maplibre";
import type { CurrentWindow } from "@/lib/era/window";
import {
  selectionCircleLayerIn,
  seriesCircleLayerIn,
} from "@/lib/map/layers/series-circle";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

type SeriesCircleLayerProps = {
  loci: MapLocusCollection;
  /** 円の不透明度を決める、era スライダーの現在窓。 */
  currentWindow: CurrentWindow;
  /**
   * 選択モードで描く事物を決める起点のシリーズ。
   * 選択が無ければ null。
   */
  selectedSeries: Series | null;
  /** `selectedSeries` と年が重なるシリーズで、選択が無ければ空配列。 */
  contemporarySeries: readonly Series[];
};

/**
 * 事物（`loci`）の各件を、現在窓（`currentWindow`）との年の重なりから求めた濃さを不透明度にした円で描く。
 * シリーズを選んでいる間は、選択中のシリーズ（`selectedSeries`）と年が重なるシリーズ（`contemporarySeries`）の事物だけを、選択の無いときと別の色で描く。
 */
export default function SeriesCircleLayer({
  loci,
  currentWindow,
  selectedSeries,
  contemporarySeries,
}: SeriesCircleLayerProps) {
  const layer =
    selectedSeries === null
      ? seriesCircleLayerIn(currentWindow, loci)
      : selectionCircleLayerIn({
          currentWindow,
          loci,
          selectedSeries,
          contemporarySeries,
        });

  return <Layer {...layer} source={SERIES_SOURCE_ID} />;
}
