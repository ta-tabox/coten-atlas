/**
 * 選んだ点の芯を縮めてから大きくする動き・外した点の芯を戻す動き・選択中の輪を広げながら消すのを繰り返す動きについて、経過時間から芯の半径と輪の半径・不透明度を求める関数を置く。
 * 求めた値を `requestAnimationFrame` で地図へ設定するのは持たず、`@/components/map/use-point-motion` が持つ。
 *
 * MapLibre の paint は CSS 変数も CSS のイージングも読めないので、時間とイージングは `POINT_MOTION` に生の値で持つ。
 */

import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import {
  SERIES_CIRCLE_LAYER,
  type SeriesLayerSpecification,
} from "@/lib/map/layers/shared";

type CircleRadius = NonNullable<
  SeriesLayerSpecification["paint"]
>["circle-radius"];

/**
 * 点の動きの時間（ミリ秒）とイージングの制御点を、`globals.css` の `@theme` のトークン名から `--` を除いた名前をキーにして持つ表。
 * 値は同じ名前のトークンと一致させ、一致は `tests/map-motion.test.ts` が確かめる。
 */
export const POINT_MOTION = {
  "ease-tap": [0.13, 0.91, 0.91, 1],
  "duration-tap": 420,
  "duration-release": 200,
  "duration-pulse": 1600,
} as const;

/** 選択中のシリーズの芯の半径の、選択していない芯に対する倍率。 */
export const SELECTED_CORE_SCALE = 1.3;

/** 選んだ点の芯を大きくする前に、最も縮める倍率。 */
const TAP_SHRUNK_SCALE = 0.8;

/** 選んだ点の芯の動きの時間のうち、芯が縮み終わるまでの割合。 */
const TAP_SHRINK_PART = 0.3;

/** 選択中の輪が広がり終える半径の、静止した輪の半径に対する倍率。 */
const PULSE_SPREAD_SCALE = 2;

const CORE_RADIUS = Number(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]);
const RING_RADIUS = Number(SELECTED_SERIES_RING_LAYER.paint?.["circle-radius"]);
const RING_OPACITY = Number(
  SELECTED_SERIES_RING_LAYER.paint?.["circle-stroke-opacity"],
);

/** `value` を 0 以上 1 以下に収めて返す。 */
function clampUnit(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

/**
 * 進み具合（`progress`、0 以上 1 以下）を、`POINT_MOTION["ease-tap"]` の 3 次ベジェ曲線で写した値を返す。
 * CSS の `cubic-bezier()` と同じく、曲線の x が `progress` になる点の y を返すので、CSS のトークン `--ease-tap` と同じ進み方になる。
 */
export function easeTap(progress: number): number {
  const [x1, y1, x2, y2] = POINT_MOTION["ease-tap"];
  const bezier = (t: number, p1: number, p2: number) =>
    3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3;

  let low = 0;
  let high = 1;

  for (let i = 0; i < 30; i += 1) {
    const middle = (low + high) / 2;

    if (bezier(middle, x1, x2) < progress) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return bezier((low + high) / 2, y1, y2);
}

/**
 * 選んだ瞬間からの経過時間（`elapsedMs`）での、芯の半径の倍率を返す。
 * 1 倍から `TAP_SHRUNK_SCALE` 倍へ縮んでから `SELECTED_CORE_SCALE` 倍へ大きくなり、`POINT_MOTION["duration-tap"]` を過ぎたら `SELECTED_CORE_SCALE` を返す。
 */
export function tapScaleAt(elapsedMs: number): number {
  const progress = clampUnit(elapsedMs / POINT_MOTION["duration-tap"]);

  if (progress < TAP_SHRINK_PART) {
    return 1 + (TAP_SHRUNK_SCALE - 1) * easeTap(progress / TAP_SHRINK_PART);
  }

  const growth = (progress - TAP_SHRINK_PART) / (1 - TAP_SHRINK_PART);

  return (
    TAP_SHRUNK_SCALE +
    (SELECTED_CORE_SCALE - TAP_SHRUNK_SCALE) * easeTap(growth)
  );
}

/**
 * 選択を外した瞬間からの経過時間（`elapsedMs`）での、外したシリーズの芯の半径の倍率を返す。
 * `SELECTED_CORE_SCALE` 倍から 1 倍へ戻り、`POINT_MOTION["duration-release"]` を過ぎたら 1 を返す。
 */
export function releaseScaleAt(elapsedMs: number): number {
  const progress = clampUnit(elapsedMs / POINT_MOTION["duration-release"]);

  return SELECTED_CORE_SCALE + (1 - SELECTED_CORE_SCALE) * easeTap(progress);
}

/**
 * 輪を動かし始めてからの経過時間（`elapsedMs`）での、選択中の輪の半径と線の不透明度を返す。
 * 輪は `POINT_MOTION["duration-pulse"]` ごとに、静止した輪の半径と不透明度から広がりながら消え、また静止した輪の大きさから始まる。
 */
export function pulseRingAt(elapsedMs: number): {
  radius: number;
  opacity: number;
} {
  const progress =
    (elapsedMs % POINT_MOTION["duration-pulse"]) /
    POINT_MOTION["duration-pulse"];

  return {
    radius: RING_RADIUS * (1 + (PULSE_SPREAD_SCALE - 1) * easeTap(progress)),
    opacity: RING_OPACITY * (1 - progress),
  };
}

/**
 * `selectedSeriesId` のシリーズの芯を `selectedScale` 倍、`releasedSeriesId` のシリーズの芯を `releasedScale` 倍、ほかの芯を 1 倍の半径で描く `circle-radius` の式を返す。
 * id が null のシリーズは式に入れず、両方とも null か同じ id なら選択中の倍率だけを使う。
 */
export function coreRadiusOf({
  selectedSeriesId,
  selectedScale,
  releasedSeriesId = null,
  releasedScale = 1,
}: {
  selectedSeriesId: string | null;
  selectedScale: number;
  releasedSeriesId?: string | null;
  releasedScale?: number;
}): CircleRadius {
  const scaled: [string, number][] = [];

  if (selectedSeriesId !== null) {
    scaled.push([selectedSeriesId, selectedScale]);
  }

  if (releasedSeriesId !== null && releasedSeriesId !== selectedSeriesId) {
    scaled.push([releasedSeriesId, releasedScale]);
  }

  // MapLibre の `match` は入力と既定値の間に 1 組以上の「値と出力」を要求するので、組が無ければ一定の半径を返す。
  if (scaled.length === 0) {
    return CORE_RADIUS;
  }

  const [[firstId, firstScale], ...rest] = scaled;

  return [
    "match",
    ["get", "seriesId"],
    firstId,
    CORE_RADIUS * firstScale,
    ...rest.flatMap(([id, scale]) => [id, CORE_RADIUS * scale]),
    CORE_RADIUS,
  ];
}
