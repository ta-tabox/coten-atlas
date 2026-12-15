"use client";

/**
 * 選択中のシリーズの点を、クラスターの円より上に、芯と淡い円で描く部品を置く。
 * 選択中でない点は `SeriesCircleLayer` が描き、クラスターより下になる。
 * source は持たず、`<Layer>` へ `SERIES_SOURCE_ID` を渡して、`SeriesLayers` の `<Source>` が載せた事物を描く。
 */

import { Layer } from "react-map-gl/maplibre";
import {
  getSelectedCircleLayersAboveCluster,
  type LocusColor,
} from "@/lib/map/layers/series-circle";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";

type SelectedSeriesCircleLayerProps = {
  /** `SeriesCircleLayer` が描く事物と色。 */
  locusColors: readonly LocusColor[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
};

/** 選択中のシリーズ（`selectedSeriesId`）の事物を、`locusColors` の色で淡い円、芯の順に描く。 */
export default function SelectedSeriesCircleLayer({
  locusColors,
  selectedSeriesId,
}: SelectedSeriesCircleLayerProps) {
  const { underlay, core } = getSelectedCircleLayersAboveCluster({
    locusColors,
    selectedSeriesId,
  });

  return (
    <>
      <Layer {...underlay} source={SERIES_SOURCE_ID} />
      <Layer {...core} source={SERIES_SOURCE_ID} />
    </>
  );
}
