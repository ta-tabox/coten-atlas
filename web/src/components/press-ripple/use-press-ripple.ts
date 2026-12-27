"use client";

/**
 * 押した位置から広がる波の中心を保持するフックを置く。
 * 中心を求める関数は持たず、`@/components/press-ripple/ripple-origin` が持つ。
 * 波を描く要素も持たず、`@/components/press-ripple/PressRipple` が持つ。
 */

import { useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import type { RippleOrigin } from "@/components/press-ripple/ripple-origin";

/**
 * 波の中心（`origin`）と、渡した中心から波を始める関数（`startRipple`）と、波を消す関数（`clearRipple`）を返す。
 * 波が出ていなければ `origin` は null。
 *
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、`startRipple` を呼んでも波を始めない。
 */
export function usePressRipple(): {
  origin: RippleOrigin | null;
  startRipple: (origin: RippleOrigin) => void;
  clearRipple: () => void;
} {
  const [origin, setOrigin] = useState<RippleOrigin | null>(null);

  function startRipple(nextOrigin: RippleOrigin): void {
    if (!readReducedMotion()) {
      setOrigin(nextOrigin);
    }
  }

  return { origin, startRipple, clearRipple: () => setOrigin(null) };
}
