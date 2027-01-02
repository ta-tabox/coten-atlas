/**
 * 年表のカードが指すシリーズの点とクラスターを目立たせる大きさの倍率を、経過時間から求める関数を置く。
 * 求めた値を地図へ設定するのは持たず、`@/components/map/motion/use-point-highlight` が持つ。
 *
 * 目立たせる点は色も輪も変えず、大きさだけを変える。
 * 赤い色と脈動する輪は選択中の点の見た目なので、目立たせる点に使うと選択中の点と見分けられない。
 */

import { easeTap } from "@/lib/map/layers/point-motion";
import { MOTION_TOKENS } from "@/lib/motion/tokens";
import { clampUnit } from "@/lib/unit-interval";

/** 目立たせる大きさの倍率を、事物とクラスターごとに持つ feature-state の名前。 */
export const HIGHLIGHT_SCALE_STATE = "highlightScale";

/** 目立たせている間に保つ大きさの倍率で、選択中の芯の倍率（`SELECTED_CORE_SCALE`）より小さくする。 */
export const HIGHLIGHTED_SCALE = 1.35;

/** 目立たせ始めに一度だけ弾むときの、最も大きい倍率。 */
const BOUNCE_SCALE = 1.7;

/** 目立たせる動きのうち、最も大きくなるまでの時間の割合。 */
const BOUNCE_PART = 0.35;

/**
 * 一度だけ弾んでから `HIGHLIGHTED_SCALE` に落ち着く動きの、経過時間（`elapsedMs`）での倍率を返す。
 * 元の大きさへ戻る途中から目立たせ直しても大きさが飛ばないよう、始めるときの倍率（`startScale`）から動かす。
 */
export function highlightScaleAt(
  elapsedMs: number,
  startScale: number,
): number {
  const progress = clampUnit(elapsedMs / MOTION_TOKENS["duration-tap"]);

  if (progress < BOUNCE_PART) {
    return (
      startScale + (BOUNCE_SCALE - startScale) * easeTap(progress / BOUNCE_PART)
    );
  }

  const settling = (progress - BOUNCE_PART) / (1 - BOUNCE_PART);

  return BOUNCE_SCALE + (HIGHLIGHTED_SCALE - BOUNCE_SCALE) * easeTap(settling);
}

/** 始めるときの倍率（`startScale`）から元の大きさへ戻る動きの、経過時間（`elapsedMs`）での倍率を返す。 */
export function unhighlightScaleAt(
  elapsedMs: number,
  startScale: number,
): number {
  const progress = clampUnit(elapsedMs / MOTION_TOKENS["duration-release"]);

  return startScale + (1 - startScale) * easeTap(progress);
}
