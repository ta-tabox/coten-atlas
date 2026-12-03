/**
 * 選択中のシリーズの事物を囲む輪のレイヤの定義と、描く事物を絞る `filter` を設定する関数を置く。
 * 選択中のシリーズと年が重なるシリーズの点の描き分けは持たず、`@/lib/map/layers/series-circle` が持つ。
 */

import type { CurrentWindow } from "@/lib/era/window";
import {
  fadesOf,
  MAP_COLORS,
  SERIES_UNDERLAY_LAYER,
  type SeriesLayerSpecification,
} from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";

/**
 * 選択中のシリーズの事物を囲む輪のレイヤの、`filter` を除いた定義。
 *
 * 塗りを持たず縁だけを描くので、`SERIES_CIRCLE_LAYER` の円の色を変えずに上へ重ねられる。
 * 描く事物を絞る `filter` は `selectedSeriesRingLayerIn` が設定する。
 */
export const SELECTED_SERIES_RING_LAYER: SeriesLayerSpecification = {
  id: "series-selected-ring",
  type: "circle",
  paint: {
    // 線は半径の外側へ描かれるので、半径を暈と同じにすると輪の内側の縁が暈の外縁に合い、朱の暈と輪が重ならない。
    "circle-radius": SERIES_UNDERLAY_LAYER.paint?.["circle-radius"],
    "circle-opacity": 0,
    "circle-stroke-width": 3,
    "circle-stroke-color": MAP_COLORS.selected,
    // 輪を半透明にして、中の朱の円より目立たせない。
    "circle-stroke-opacity": 0.28,
    // 選択中の輪は半径と不透明度を毎フレーム設定し直すので、既定の 300ms の遷移を残すと輪が動きに遅れる。
    "circle-radius-transition": { duration: 0 },
    "circle-stroke-opacity-transition": { duration: 0 },
  },
};

/**
 * `SELECTED_SERIES_RING_LAYER` に、`selectedSeriesId` のシリーズの事物のうち `currentWindow` と重なるものだけを描く `filter` を設定したレイヤを返す。
 * `selectedSeriesId` が null なら、どの事物も描かない `filter` を設定する。
 *
 * 窓と重ならない事物に輪を描くと、`seriesCircleLayerIn` が除いた円の在り処だけが地図に残る。
 */
export function selectedSeriesRingLayerIn({
  currentWindow,
  loci,
  selectedSeriesId,
}: {
  currentWindow: CurrentWindow;
  loci: MapLocusCollection;
  selectedSeriesId: string | null;
}): SeriesLayerSpecification {
  const ringLocusIds = fadesOf(currentWindow, loci)
    .filter(({ seriesId }) => seriesId === selectedSeriesId)
    .map(({ id }) => id);

  return {
    ...SELECTED_SERIES_RING_LAYER,
    filter: ["in", ["get", "id"], ["literal", ringLocusIds]],
  };
}
