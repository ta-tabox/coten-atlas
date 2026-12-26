"use client";

/**
 * 押した位置から広がる波の中心を、押下の位置から求める関数と、保持するフックを置く。
 * 波を描く要素は持たず、`@/components/press-ripple/PressRipple` が持つ。
 */

import { type MouseEvent, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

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

/**
 * 波の中心（`ripple`）と、渡した中心から波を始める関数（`startRipple`）と、波を消す関数（`clearRipple`）を返す。
 * 波が出ていなければ `ripple` は null。
 *
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、`startRipple` を呼んでも波を始めない。
 */
export function usePressRipple(): {
  ripple: RippleOrigin | null;
  startRipple: (origin: RippleOrigin) => void;
  clearRipple: () => void;
} {
  const [ripple, setRipple] = useState<RippleOrigin | null>(null);

  function startRipple(origin: RippleOrigin): void {
    if (!readReducedMotion()) {
      setRipple(origin);
    }
  }

  return { ripple, startRipple, clearRipple: () => setRipple(null) };
}
