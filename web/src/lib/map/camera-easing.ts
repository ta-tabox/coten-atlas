/**
 * 地図のカメラの移動を、決めた時間だけ待ってから始めるイージングの関数を作る関数を置く。
 *
 * MapLibre のカメラの移動は待ち時間を指定できないので、移動の時間に待ち時間を足し、待ち時間の間は進み具合を 0 のままにするイージングで代える。
 * タイマーで移動を遅らせないので、待ち時間の途中の次の移動や利用者の操作による打ち切りは MapLibre が扱う。
 */

import { EASE, getCubicBezier } from "@/lib/motion/cubic-bezier";

/** 待ち時間の後の移動の進み方で、MapLibre の既定と同じ CSS の `ease`。 */
const ease = getCubicBezier(EASE);

/**
 * 待ち時間（`delayMs`）の間は 0 を返し、その後の移動の時間（`moveMs`）で `ease` の曲線に沿って 1 まで進むイージングを返す。
 * カメラの移動の `duration` には `delayMs + moveMs` を渡す。
 */
export function getDelayedEasing(
  delayMs: number,
  moveMs: number,
): (progress: number) => number {
  const delayPart = delayMs / (delayMs + moveMs);

  return (progress) => {
    if (progress <= delayPart) {
      return 0;
    }

    return ease((progress - delayPart) / (1 - delayPart));
  };
}
