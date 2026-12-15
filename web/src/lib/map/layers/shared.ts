/**
 * シリーズを描くどのレイヤも使う、source の id・円のレイヤ・カレントウィンドウから事物の濃さを求める関数を置く。
 * レイヤごとの定義と `filter` を組む関数は持たず、同じディレクトリのレイヤごとのモジュールが持つ。
 *
 * 第一段階の geometry は Point だけなので、レイヤはどれも circle で足りる。
 * `['geometry-type']` で図形を分ける枝は第二段階まで無い。
 *
 * 円の色の段は、era スライダーのカレントウィンドウから求めた事物ごとの濃さだけで決まり、シリーズの属性で変えない。
 * 事物ごとの濃さは `@/lib/era/window` の関数で求めて段の色を式へ埋め込み、同じ計算を MapLibre の式で書き直さない。
 * 書き直さない理由は docs/adr/20260911-era-fade-computed-in-typescript.md、濃さを不透明度でなく色の段で描く理由は docs/adr/20261203-era-fade-color-tiers.md が持つ。
 *
 * MapLibre の paint は CSS 変数を読めないので、円と輪の色は `MAP_COLORS` に生の値で持つ。
 */

import type {
  CircleLayerSpecification,
  SymbolLayerSpecification,
} from "react-map-gl/maplibre";
import { type CurrentWindow, getFade, overlapRatio } from "@/lib/era/window";
import type { MapLocusCollection } from "@/lib/map/loci";

/**
 * シリーズを描くレイヤ 1 枚の、`source` を除いた MapLibre の circle レイヤの定義。
 * `source` は持たず、`@/components/map/layers/` の部品が `SERIES_SOURCE_ID` を `<Layer>` へ渡す。
 *
 * `@/lib/map/layers/` のうちこのファイル以外は `react-map-gl/maplibre` を import できないので、レイヤの型はこの別名で受け取る。
 */
export type SeriesLayerSpecification = Omit<CircleLayerSpecification, "source">;

/** `SeriesLayerSpecification` の symbol 版で、クラスターの件数の文字のレイヤに使う。 */
export type SeriesSymbolLayerSpecification = Omit<
  SymbolLayerSpecification,
  "source"
>;

/**
 * 地図の円と輪の色を、`globals.css` の `@theme` のトークン名から `--color-` を除いた名前をキーにして持つ表。
 * 値は同じ名前のトークンと一致させ、一致は `tests/map-colors.test.ts` が確かめる。
 */
export const MAP_COLORS = {
  paper: "#ffffff",
  dot: "#8c4a32",
  "dot-mid": "#ad7e6c",
  "dot-faint": "#c8a99c",
  selected: "#d94826",
} as const;

export const SERIES_SOURCE_ID = "series-loci";

/**
 * 事物の円の白い縁の幅（px）。
 *
 * 縁が無いと、薄い色の円が海岸線や国境の線と重なったときに背景と見分けられない。
 */
export const HALO_WIDTH = 1.5;

/**
 * 事物を 1 件ずつ不透明な小さい円（芯）で描くレイヤの、濃さの色と `filter` を除いた定義。
 *
 * カレントウィンドウから求めた濃さを色にしたレイヤは `@/lib/map/layers/series-circle` の `seriesCircleLayerIn` が返す。
 */
export const SERIES_CIRCLE_LAYER: SeriesLayerSpecification = {
  id: "series-circle",
  type: "circle",
  paint: {
    "circle-radius": 6,
    "circle-color": MAP_COLORS.dot,
    "circle-stroke-color": MAP_COLORS.paper,
    "circle-stroke-width": HALO_WIDTH,
    // 選んだ点の芯は半径を毎フレーム設定し直すので、既定の 300ms の遷移を残すと半径が動かない。
    "circle-radius-transition": { duration: 0 },
  },
};

/**
 * 芯の下に敷く、芯と同じ色の半透明の大きい円（以下、淡い円）のレイヤの、色と `filter` を除いた定義。
 * 色と `filter` は `@/lib/map/layers/series-circle` の `getUnderlayLayer` が芯のレイヤから写す。
 *
 * 地図のクリックとホバーの判定はこのレイヤで取るので、押せる範囲は淡い円の半径になる。
 * 淡い円の不透明度は見た目を軽くするための一定の値で、事物の濃さは芯の色の段だけが示す。
 */
export const SERIES_UNDERLAY_LAYER: SeriesLayerSpecification = {
  id: "series-underlay",
  type: "circle",
  paint: {
    "circle-radius": 12,
    "circle-color": MAP_COLORS.dot,
    "circle-opacity": 0.25,
  },
};

/** カレントウィンドウと重なる事物 1 件の id・シリーズの id と、重なりから求めた濃さ（0 を超え 1 以下）。 */
export type LocusFade = {
  id: string;
  seriesId: string;
  fade: number;
};

/**
 * `loci` のうち `currentWindow` と重なる事物について、id・シリーズの id・濃さを返す。
 * 濃さが 0 の事物は含めない。
 *
 * 円の `filter` と輪の `filter` と一覧パネルの数がこの関数から導かれるので、地図に描く事物の判定を別の式で書き直さない。
 */
export function getFades(
  currentWindow: CurrentWindow,
  loci: MapLocusCollection,
): LocusFade[] {
  return loci.features
    .map((locus) => ({
      id: locus.properties.id,
      seriesId: locus.properties.seriesId,
      fade: getFade(
        overlapRatio(currentWindow, {
          start: locus.properties.timeStart,
          end: locus.properties.timeEnd,
        }),
      ),
    }))
    .filter(({ fade }) => fade > 0);
}

/**
 * `loci` のうち `currentWindow` と重なる事物を持つシリーズの id を返す。
 *
 * 一覧パネルが「地図に出ているシリーズ」を数えるときに呼ぶ。
 * 判定を `seriesCircleLayerIn` の `filter` と同じ `getFades` から導くので、パネルの一覧と地図に描かれた円が食い違わない。
 */
export function seriesIdsOnMapIn(
  currentWindow: CurrentWindow,
  loci: MapLocusCollection,
): Set<string> {
  return new Set(getFades(currentWindow, loci).map(({ seriesId }) => seriesId));
}
