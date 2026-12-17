/**
 * 地図の点が現れるときに中心から広がり、消えるときに中心へ縮む動きの、対象の事物と経過時間ごとの値を求める関数を置く。
 * 求めた値を `requestAnimationFrame` で地図へ設定するのは持たず、`@/components/map/motion/use-presence-frames` が持つ。
 *
 * 事物ごとの大きさの倍率は MapLibre の feature-state（`PRESENCE_STATE`）に持たせ、芯と淡い円の半径の式は `withPresenceScale` でその倍率を乗じる。
 * 選んだ点の芯の動き（`@/lib/map/layers/point-motion`）も `circle-radius` を毎フレーム設定し直すので、倍率を式の外の feature-state に置くと、二つの動きが同じ paint を取り合わない。
 */

import { easeTap } from "@/lib/map/layers/point-motion";
import {
  MAP_COLORS,
  SERIES_CIRCLE_LAYER,
  type SeriesLayerSpecification,
} from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

type CircleRadius = NonNullable<
  SeriesLayerSpecification["paint"]
>["circle-radius"];

/** 点が現れる・消える動きが事物ごとに設定する feature-state の名前。 */
export const PRESENCE_STATE = {
  /** 芯と淡い円の半径の倍率で、0 なら見えず 1 なら本来の大きさ。 */
  scale: "presenceScale",
  /** 現れた点から外へ広がる輪の半径の、芯の半径に対する倍率。 */
  ringScale: "appearRingScale",
  /** 現れた点から外へ広がる輪の線の不透明度。 */
  ringOpacity: "appearRingOpacity",
} as const;

/**
 * 消え終えた点とクラスターの倍率 0 を、描画する対象から外れるまで待ってから外すまでの時間（ミリ秒）。
 * feature-state はすぐ描画に効くが、filter や source のデータの変更は worker が処理して数フレーム遅れるので、先に倍率を外すと消えたものが本来の大きさで一瞬描かれる。
 */
export const HIDDEN_STATE_CLEAR_MS = 1000;

/**
 * 点が現れるときの輪の時間（ミリ秒）。
 * 輪は点が広がり終えた後も外へ薄れ続けるので、広がる時間（`MOTION_TOKENS["duration-tap"]`）より長くする。
 */
export const APPEAR_RING_MS = 600;

/** 現れた点の輪が広がり終える半径の、芯の半径に対する倍率。 */
const APPEAR_RING_SPREAD_SCALE = 4;

/** 現れた点の輪の、広がり始めの線の不透明度。 */
const APPEAR_RING_OPACITY = 0.5;

const CORE_RADIUS = Number(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]);

/** `value` を 0 以上 1 以下に収めて返す。 */
function clampUnit(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

/**
 * 前の描画の事物の id（`previousIds`）と今の描画の事物の id（`currentIds`）から、今の描画で新しく現れた事物の id と、前の描画から消えた事物の id を返す。
 * どちらも、元の配列の並びのまま返す。
 */
export function getPresenceChange(
  previousIds: readonly string[],
  currentIds: readonly string[],
): { appearingIds: string[]; disappearingIds: string[] } {
  const previous = new Set(previousIds);
  const current = new Set(currentIds);

  return {
    appearingIds: currentIds.filter((id) => !previous.has(id)),
    disappearingIds: previousIds.filter((id) => !current.has(id)),
  };
}

/**
 * 現れる点が中心から本来の大きさまで広がる動きの、経過時間（`elapsedMs`）での半径の倍率を返す。
 * 動き終えた後は 1 を返す。
 */
export function appearScaleAt(elapsedMs: number): number {
  return easeTap(clampUnit(elapsedMs / MOTION_TOKENS["duration-tap"]));
}

/**
 * 消える点が本来の大きさから中心へ縮む動きの、経過時間（`elapsedMs`）での半径の倍率を返す。
 * 動き終えた後は 0 を返す。
 */
export function disappearScaleAt(elapsedMs: number): number {
  return 1 - appearScaleAt(elapsedMs);
}

/**
 * 現れた点から輪が外へ広がりながら薄れる動きの、経過時間（`elapsedMs`）での輪の半径の倍率と線の不透明度を返す。
 * 動き終えた後は、不透明度 0 を返す。
 */
export function appearRingAt(elapsedMs: number): {
  scale: number;
  opacity: number;
} {
  const progress = clampUnit(elapsedMs / APPEAR_RING_MS);

  return {
    scale: 1 + (APPEAR_RING_SPREAD_SCALE - 1) * easeTap(progress),
    opacity: APPEAR_RING_OPACITY * (1 - progress),
  };
}

/**
 * 半径の式（`radius`）に、事物ごとの `PRESENCE_STATE.scale` の倍率を乗じた式を返す。
 * 倍率を設定していない事物は 1 倍で描く。
 */
export function withPresenceScale(radius: CircleRadius): CircleRadius {
  return [
    "*",
    radius,
    ["coalesce", ["feature-state", PRESENCE_STATE.scale], 1],
  ] as CircleRadius;
}

/**
 * 現れた点から外へ広がる輪を描くレイヤの定義。
 *
 * 塗りを持たず縁だけを描き、半径と不透明度は事物ごとの feature-state から読むので、輪の動きを設定していない事物は描かれない。
 * 淡い円の外へ広がるので、芯と淡い円のレイヤより後に置く。
 */
export const APPEAR_RING_LAYER: SeriesLayerSpecification = {
  id: "series-appear-ring",
  type: "circle",
  paint: {
    "circle-radius": [
      "*",
      CORE_RADIUS,
      ["coalesce", ["feature-state", PRESENCE_STATE.ringScale], 1],
    ],
    "circle-opacity": 0,
    "circle-stroke-width": 1.5,
    "circle-stroke-color": MAP_COLORS.dot,
    "circle-stroke-opacity": [
      "coalesce",
      ["feature-state", PRESENCE_STATE.ringOpacity],
      0,
    ],
  },
};
