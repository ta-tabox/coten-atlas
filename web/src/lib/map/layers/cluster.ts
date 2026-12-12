/**
 * クラスターの二重円と件数の文字を描くレイヤの定義を置く。
 * 単独の点の円は持たず、`@/lib/map/layers/shared` が持つ。
 *
 * クラスターは単独の点と同じ二重円（芯と淡い円）にし、芯の中に件数を出す。
 * 大きさは単独の点とクラスターの 2 段だけで、件数では変えない。
 */

import {
  HALO_WIDTH,
  MAP_COLORS,
  type SeriesLayerSpecification,
  type SeriesSymbolLayerSpecification,
} from "@/lib/map/layers/shared";

export const CLUSTER_SOURCE_ID = "series-clusters";

/** クラスターの淡い円のレイヤで、地図のクリックとホバーの判定は `CLUSTER_UNDERLAY_LAYER` で取る。 */
export const CLUSTER_UNDERLAY_LAYER: SeriesLayerSpecification = {
  id: "series-cluster-underlay",
  type: "circle",
  paint: {
    "circle-radius": 15,
    "circle-color": MAP_COLORS.dot,
    "circle-opacity": 0.25,
  },
};

/** 件数の文字が収まる大きさの芯のレイヤ。 */
export const CLUSTER_CIRCLE_LAYER: SeriesLayerSpecification = {
  id: "series-cluster-circle",
  type: "circle",
  paint: {
    "circle-radius": 9,
    "circle-color": MAP_COLORS.dot,
    "circle-stroke-color": MAP_COLORS.paper,
    "circle-stroke-width": HALO_WIDTH,
  },
};

/**
 * 芯の中へ件数を出す文字のレイヤ。
 * 字体名は、`BASEMAP_STYLE_URL` のスタイルが配る glyph にある名前でなければならず、無い名前を渡すと件数の文字が描かれない。
 */
export const CLUSTER_COUNT_LAYER: SeriesSymbolLayerSpecification = {
  id: "series-cluster-count",
  type: "symbol",
  layout: {
    "text-field": ["to-string", ["get", "count"]],
    "text-font": ["Noto Sans Bold"],
    "text-size": 11,
    "text-allow-overlap": true,
    "text-ignore-placement": true,
  },
  paint: { "text-color": MAP_COLORS.paper },
};
