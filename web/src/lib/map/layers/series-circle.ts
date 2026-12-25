/**
 * 代表点の芯と淡い円のレイヤへ、カレントウィンドウから求めた事物ごとの濃さを 3 段の色と `filter` として設定する関数を置く。
 * 円のレイヤそのものの定義と、濃さを求める `getFades` は持たず、`@/lib/map/layers/shared` が持つ。
 *
 * シリーズを選んでいる間（選択モード）は、選択中のシリーズと年が重なるシリーズの事物だけを描き、選択中のシリーズの事物だけを別の色で塗る。
 * 選択モードでもレイヤの id を `SERIES_CIRCLE_LAYER`・`SERIES_UNDERLAY_LAYER` と同じにするので、クリックとホバーの判定は選択の有無で変わらない。
 */

import type { CurrentWindow } from "@/lib/era/window";
import { getShownSeries } from "@/lib/map/contemporary-series";
import {
  getCoreRadius,
  SELECTED_CORE_SCALE,
} from "@/lib/map/layers/point-motion";
import { withPresenceScale } from "@/lib/map/layers/point-presence";
import {
  getFades,
  HALO_WIDTH,
  MAP_COLORS,
  SERIES_CIRCLE_LAYER,
  SERIES_UNDERLAY_LAYER,
  type SeriesLayerSpecification,
} from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import type { Series } from "@/lib/schema/series";

type CircleColor = NonNullable<
  SeriesLayerSpecification["paint"]
>["circle-color"];

/** 選択中のシリーズの円の白い縁の幅（px）で、`HALO_WIDTH` より太くして選択中の円を際立たせる。 */
const SELECTED_HALO_WIDTH = 1.8;

/** 円を最も濃い `MAP_COLORS.dot` で描く、濃さの下限。 */
const FULL_DOT_MIN_FADE = 2 / 3;

/** 円を中間の `MAP_COLORS["dot-mid"]` で描く、濃さの下限。 */
const MID_DOT_MIN_FADE = 1 / 3;

/**
 * 事物の濃さ（`fade`、0 を超え 1 以下）を、円を塗る 3 段の色のどれかにして返す。
 *
 * 濃さを不透明度にすると、薄い円が下の地図の色と混ざって場所ごとに違う色に見えるので、不透明な色の段に分ける。
 */
export function getDotColor(fade: number): string {
  if (fade >= FULL_DOT_MIN_FADE) {
    return MAP_COLORS.dot;
  }

  if (fade >= MID_DOT_MIN_FADE) {
    return MAP_COLORS["dot-mid"];
  }

  return MAP_COLORS["dot-faint"];
}

/** 地図に描く事物 1 件の id と、その事物の円を塗る色。 */
export type LocusColor = { id: string; color: string };

/**
 * `colors` の各事物をその色で塗る式を、事物の `id` で選ぶ形で返す。
 * `colors` が空なら `MAP_COLORS.dot` を返す。
 *
 * MapLibre の `match` は入力と既定値の間に 1 組以上の「値と出力」を要求するので、空の `colors` から `match` を組むと式が不正になる。
 */
function colorByLocusId(colors: readonly LocusColor[]): CircleColor {
  if (colors.length === 0) {
    return MAP_COLORS.dot;
  }

  const [first, ...rest] = colors;

  return [
    "match",
    ["get", "id"],
    first.id,
    first.color,
    ...rest.flatMap(({ id, color }) => [id, color]),
    MAP_COLORS.dot,
  ];
}

/**
 * `SERIES_CIRCLE_LAYER` に、`colors` の事物だけを描く `filter` と、各事物をその色で塗る `circle-color` を設定したレイヤを返す。
 * 半径には、点が現れる・消える動きの倍率（`withPresenceScale`）を乗じる。
 *
 * 消えていく途中の事物を描き足すときにも、同じ形の `filter` と色を組むので、`@/components/map/motion/use-point-presence` も呼ぶ。
 */
export function getCircleLayer(
  colors: readonly LocusColor[],
): SeriesLayerSpecification {
  return {
    ...SERIES_CIRCLE_LAYER,
    filter: ["in", ["get", "id"], ["literal", colors.map(({ id }) => id)]],
    paint: {
      ...SERIES_CIRCLE_LAYER.paint,
      "circle-radius": withPresenceScale(
        SERIES_CIRCLE_LAYER.paint?.["circle-radius"],
      ),
      "circle-color": colorByLocusId(colors),
      // MapLibre は feature ごとに値が変わる式を遷移の途中で補間せず、遷移が終わるまで前の値を描き続ける。
      // 既定の 300ms を残すと、スライダーを動かしている間は円の色が変わらない。
      "circle-color-transition": { duration: 0 },
    },
  };
}

/**
 * 地図に描く事物の id と円の色を、`currentWindow` と `loci` の各事物の年の重なりから求め、重なりの濃さが 0 の事物を除いて返す。
 *
 * `selectedSeries` が null ならどの事物も濃さを `getDotColor` の 3 段の色にし、`selectedSeries` があれば年が重なるシリーズ（`contemporarySeries`）と選択中のシリーズの事物だけを含めて、選択中のシリーズの事物を `MAP_COLORS.selected` にする。
 * `contemporarySeries` は `@/lib/map/contemporary-series` の `getContemporarySeries` が返した値を渡す。
 */
export function getLocusColors({
  currentWindow,
  loci,
  selectedSeries,
  contemporarySeries,
}: {
  currentWindow: CurrentWindow;
  loci: MapLocusCollection;
  selectedSeries: Series | null;
  contemporarySeries: readonly Series[];
}): LocusColor[] {
  if (selectedSeries === null) {
    return getFades(currentWindow, loci).map(({ id, fade }) => ({
      id,
      color: getDotColor(fade),
    }));
  }

  const shownSeriesIds: ReadonlySet<string> = new Set(
    getShownSeries(selectedSeries, contemporarySeries).map(({ id }) => id),
  );
  const shownLoci: MapLocusCollection = {
    ...loci,
    features: loci.features.filter(({ properties }) =>
      shownSeriesIds.has(properties.seriesId),
    ),
  };

  return getFades(currentWindow, shownLoci).map(({ id, seriesId, fade }) => ({
    id,
    color:
      seriesId === selectedSeries.id ? MAP_COLORS.selected : getDotColor(fade),
  }));
}

/**
 * `SERIES_CIRCLE_LAYER` に、`currentWindow` と `loci` の各事物の年の重なりから求めた濃さを、`getDotColor` の 3 段の色として設定したレイヤを返す。
 *
 * 濃さが 0 の事物は `filter` で地図から除く。
 */
export function seriesCircleLayerIn(
  currentWindow: CurrentWindow,
  loci: MapLocusCollection,
): SeriesLayerSpecification {
  return getCircleLayer(
    getLocusColors({
      currentWindow,
      loci,
      selectedSeries: null,
      contemporarySeries: [],
    }),
  );
}

/**
 * `seriesCircleLayerIn` の円のうち、選択中のシリーズ（`selectedSeries`）と年が重なるシリーズ（`contemporarySeries`）の事物だけを描くレイヤを返す。
 * 選択中のシリーズの事物は `MAP_COLORS.selected` で塗って芯を `SELECTED_CORE_SCALE` 倍に大きくし、重なったほかの事物より手前に描く。
 * 年が重なるシリーズの事物は、選択の無いときと同じ `getDotColor` の 3 段の色で塗る。
 * `selectedSeries` が時期を持たなければ、どの事物も描かない `filter` を設定する。
 * `selectedSeries` が null なら、`seriesCircleLayerIn` と同じ円を返す。
 *
 * `contemporarySeries` は `@/lib/map/contemporary-series` の `getContemporarySeries` が返した値を渡す。
 */
export function selectionCircleLayerIn({
  currentWindow,
  loci,
  selectedSeries,
  contemporarySeries,
}: {
  currentWindow: CurrentWindow;
  loci: MapLocusCollection;
  selectedSeries: Series | null;
  contemporarySeries: readonly Series[];
}): SeriesLayerSpecification {
  return getSelectionCircleLayer({
    locusColors: getLocusColors({
      currentWindow,
      loci,
      selectedSeries,
      contemporarySeries,
    }),
    selectedSeriesId: selectedSeries?.id ?? null,
  });
}

/**
 * `getLocusColors` が返した事物と色（`locusColors`）を描く芯のレイヤを、`selectedSeriesId` のシリーズの事物を大きく手前に描く形で返す。
 * `selectedSeriesId` が null なら、`getCircleLayer` の円をそのまま返す。
 *
 * 地図の画面は、点が現れる・消える動きにも同じ `locusColors` を渡すので、事物と色を一度だけ求めてこの関数へ渡す。
 */
export function getSelectionCircleLayer({
  locusColors,
  selectedSeriesId,
}: {
  locusColors: readonly LocusColor[];
  selectedSeriesId: string | null;
}): SeriesLayerSpecification {
  const layer = getCircleLayer(locusColors);

  if (selectedSeriesId === null) {
    return layer;
  }

  return {
    ...layer,
    layout: {
      // circle レイヤは `circle-sort-key` の大きい事物を後に描くので、選択中のシリーズの事物が重なった事物の上に出る。
      "circle-sort-key": ["match", ["get", "seriesId"], selectedSeriesId, 1, 0],
    },
    paint: {
      ...layer.paint,
      "circle-radius": withPresenceScale(
        getCoreRadius({
          selectedSeriesId,
          selectedScale: SELECTED_CORE_SCALE,
        }),
      ),
      "circle-stroke-width": [
        "match",
        ["get", "seriesId"],
        selectedSeriesId,
        SELECTED_HALO_WIDTH,
        HALO_WIDTH,
      ],
    },
  };
}

/**
 * `core`（`seriesCircleLayerIn` か `selectionCircleLayerIn` が返した芯のレイヤ）と同じ事物を同じ色で描く、`SERIES_UNDERLAY_LAYER` の淡い円のレイヤを返す。
 *
 * 色・描く順・`filter` を芯から写すので、選択モードの絞り込みと色の切り替えと重なりの順は芯と淡い円で食い違わない。
 */
export function getUnderlayLayer(
  core: SeriesLayerSpecification,
): SeriesLayerSpecification {
  return {
    ...SERIES_UNDERLAY_LAYER,
    filter: core.filter,
    // MapLibre は値が undefined の `layout` の欄を拒否するので、芯が `layout` を持つときだけ写す。
    ...(core.layout === undefined ? {} : { layout: core.layout }),
    paint: {
      ...SERIES_UNDERLAY_LAYER.paint,
      "circle-radius": withPresenceScale(
        SERIES_UNDERLAY_LAYER.paint?.["circle-radius"],
      ),
      "circle-color": core.paint?.["circle-color"],
      "circle-color-transition": core.paint?.["circle-color-transition"],
    },
  };
}

/**
 * 選択中のシリーズの点を、クラスターの円より上に描く芯と淡い円のレイヤの id。
 * 選択中でない点を描く芯と淡い円（`SERIES_CIRCLE_LAYER`・`SERIES_UNDERLAY_LAYER`）は、クラスターより下にある。
 */
export const SELECTED_ABOVE_CLUSTER_LAYER_IDS = {
  underlay: "series-selected-underlay",
  core: "series-selected-circle",
} as const;

/**
 * 選択中のシリーズ（`selectedSeriesId`）の点だけを、クラスターの円より上に描く芯と淡い円のレイヤを返す。
 * 事物と色は `getSelectionCircleLayer` と同じで、`locusColors` を渡す。
 * `selectedSeriesId` が null なら、どの点も描かない。
 *
 * `usePointPresence` と `usePointMotion` が、選択の有無によらず同じ id へ filter と paint を設定するので、同じ id を返す。
 * 選択中でない点は `getUnselectedCircleLayer` のレイヤが描く。
 */
export function getSelectedCircleLayersAboveCluster({
  locusColors,
  selectedSeriesId,
}: {
  locusColors: readonly LocusColor[];
  selectedSeriesId: string | null;
}): { underlay: SeriesLayerSpecification; core: SeriesLayerSpecification } {
  const layer = getSelectionCircleLayer({ locusColors, selectedSeriesId });
  const core: SeriesLayerSpecification = {
    ...layer,
    id: SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
    filter: [
      "all",
      layer.filter,
      ["==", ["get", "seriesId"], selectedSeriesId ?? ""],
    ] as SeriesLayerSpecification["filter"],
  };

  return {
    core,
    underlay: {
      ...getUnderlayLayer(core),
      id: SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
    },
  };
}

/**
 * `layer` が描く事物から、`seriesId` のシリーズの事物を除く `filter` を足したレイヤを返す。
 * `seriesId` が null なら、`layer` をそのまま返す。
 */
export function withoutSeries(
  layer: SeriesLayerSpecification,
  seriesId: string | null,
): SeriesLayerSpecification {
  if (seriesId === null) {
    return layer;
  }

  return {
    ...layer,
    filter: [
      "all",
      layer.filter,
      ["!=", ["get", "seriesId"], seriesId],
    ] as SeriesLayerSpecification["filter"],
  };
}

/**
 * `locusColors` の事物のうち、選択中のシリーズ（`selectedSeriesId`）の事物を除いて描く芯のレイヤを返す。
 * 選択中のシリーズの事物は、クラスターの上の `getSelectedCircleLayersAboveCluster` のレイヤが描く。
 * `selectedSeriesId` が null なら、`getCircleLayer` の円をそのまま返す。
 */
export function getUnselectedCircleLayer({
  locusColors,
  selectedSeriesId,
}: {
  locusColors: readonly LocusColor[];
  selectedSeriesId: string | null;
}): SeriesLayerSpecification {
  return withoutSeries(getCircleLayer(locusColors), selectedSeriesId);
}
