/**
 * 押した位置から広がる波の中心の型と、押下の位置から中心を求める関数を置く。
 * 求めた中心は保持せず、`@/components/press-ripple/use-press-ripple` が保持する。
 */

import type { MouseEvent } from "react";

/**
 * 波の中心。
 * 押した要素の左上からの位置（px）。
 */
export type RippleOrigin = { x: number; y: number };

/** 押下（`event`）の位置から、波の中心を求める。 */
export function getRippleOrigin(event: MouseEvent<HTMLElement>): RippleOrigin {
  const rect = event.currentTarget.getBoundingClientRect();

  // キーボードの押下は位置を持たない（`detail` が 0）ので、波は要素の中央から広げる。
  return event.detail === 0
    ? { x: rect.width / 2, y: rect.height / 2 }
    : { x: event.clientX - rect.left, y: event.clientY - rect.top };
}
