"use client";

/**
 * 選択中のシリーズの点を、クラスターの円より上に描き直す部品を置く。
 * `SeriesCircleLayer` は選択中の点も描くが、クラスターより下なので、クラスターに重なる位置の選択中の点は隠れる。
 * この部品は、選択中の点だけをクラスターより上に描き直し、選択中でない点は描かない。
 * source は持たず、`<Layer>` へ `SERIES_SOURCE_ID` を渡して、`SeriesLayers` の `<Source>` が載せた事物を描く。
 */

import { Layer } from "react-map-gl/maplibre";
import {
  type LocusColor,
  selectedCircleLayersAboveClusterOf,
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
  const { underlay, core } = selectedCircleLayersAboveClusterOf({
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
