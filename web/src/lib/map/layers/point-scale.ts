/**
 * 点とクラスターの円の半径に、別々の動きが設定した大きさの倍率をすべて乗じる式を返す関数を置く。
 * 倍率の値は持たず、現れる・消える動きは `@/lib/map/layers/point-presence`、目立たせる動きは `@/lib/map/layers/point-highlight` が持つ。
 *
 * 動きごとに別の feature-state を使うので、現れる途中の点を目立たせても、片方の動きがもう片方の倍率を上書きしない。
 */

import { HIGHLIGHT_SCALE_STATE } from "@/lib/map/layers/point-highlight";
import { PRESENCE_STATE } from "@/lib/map/layers/point-presence";
import type { SeriesLayerSpecification } from "@/lib/map/layers/shared";

type CircleRadius = NonNullable<
  SeriesLayerSpecification["paint"]
>["circle-radius"];

/**
 * 半径の式（`radius`）に、現れる・消える動きの倍率と、目立たせる動きの倍率を乗じた式を返す。
 * 倍率を設定していない事物とクラスターは 1 倍で描く。
 */
export function getScaledRadius(radius: CircleRadius): CircleRadius {
  return [
    "*",
    radius,
    ["coalesce", ["feature-state", PRESENCE_STATE.scale], 1],
    ["coalesce", ["feature-state", HIGHLIGHT_SCALE_STATE], 1],
  ] as CircleRadius;
}
