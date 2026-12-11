"use client";

/**
 * 押した位置から広がる波の中心を、押下の位置から求めて保持するフックを置く。
 * 波を描く要素は持たず、`@/components/press-ripple/PressRipple` が持つ。
 */

import { type MouseEvent, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

/**
 * 波の中心。
 * 押した要素の左上からの位置（px）。
 */
export type RippleOrigin = { x: number; y: number };

/**
 * 波の中心（`ripple`）と、押下から波を始める関数（`startRipple`）と、波を消す関数（`clearRipple`）を返す。
 * 波が出ていなければ `ripple` は null。
 *
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、`startRipple` を呼んでも波を始めない。
 */
export function usePressRipple(): {
  ripple: RippleOrigin | null;
  startRipple: (event: MouseEvent<HTMLElement>) => void;
  clearRipple: () => void;
} {
  const [ripple, setRipple] = useState<RippleOrigin | null>(null);

  function startRipple(event: MouseEvent<HTMLElement>): void {
    if (readReducedMotion()) {
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    // キーボードの押下は位置を持たない（`detail` が 0）ので、波は要素の中央から広げる。
    setRipple(
      event.detail === 0
        ? { x: rect.width / 2, y: rect.height / 2 }
        : { x: event.clientX - rect.left, y: event.clientY - rect.top },
    );
  }

  return { ripple, startRipple, clearRipple: () => setRipple(null) };
}
