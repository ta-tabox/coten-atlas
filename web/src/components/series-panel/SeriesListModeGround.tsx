"use client";

/**
 * 一覧の切り替えで選んでいる側の白い地を描き、選び直すと前の側から滑らせる部品を置く。
 * 名前と件数のボタンは持たず、`SeriesListModeTabs` と `SeriesListModeToggle` が並べる。
 */

import { useLayoutEffect, useRef } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

/** 親の中での地の左端と幅（px）。 */
type GroundSpan = { left: number; width: number };

type SeriesListModeGroundProps = {
  /** 2 列目の横断テーマの側を選んでいるか。 */
  isCrossThemeOpen: boolean;
  /** 地の角の丸み。 */
  className: string;
};

/**
 * 2 列 1 行のグリッドの、選んでいる側の列いっぱいに白い地を描く。
 * 地は `z-index` が負なので、親は `relative isolate grid` を持ち、地をボタンの文字の奥、親の背景の手前に留める。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export default function SeriesListModeGround({
  isCrossThemeOpen,
  className,
}: SeriesListModeGroundProps) {
  const groundRef = useRef<HTMLSpanElement>(null);
  const lastSpan = useRef<GroundSpan | null>(null);
  const slide = useRef<Animation | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 地の位置は、選んでいる側が変わったときだけ変わる。
  useLayoutEffect(() => {
    // 滑っている途中の地は幅も動いているので、動きを止めてから測る。
    slide.current?.cancel();

    const ground = groundRef.current;

    // 非表示の祖先を持つ間は位置も幅も 0 と測られるので、前の位置として残さない。
    if (ground === null || ground.offsetWidth === 0) {
      return;
    }

    const before = lastSpan.current;
    const span = { left: ground.offsetLeft, width: ground.offsetWidth };

    lastSpan.current = span;

    if (before === null || before.left === span.left || readReducedMotion()) {
      return;
    }

    slide.current = ground.animate(
      [
        {
          transform: `translateX(${before.left - span.left}px)`,
          width: `${before.width}px`,
        },
        { transform: "none", width: `${span.width}px` },
      ],
      {
        duration: MOTION_TOKENS["duration-release"],
        easing: `cubic-bezier(${MOTION_TOKENS["ease-tap"].join(", ")})`,
      },
    );
  }, [isCrossThemeOpen]);

  return (
    <span
      ref={groundRef}
      aria-hidden="true"
      data-mode-ground
      className={`absolute inset-0 -z-1 row-start-1 row-end-2 bg-paper shadow-sm ${isCrossThemeOpen ? "col-start-2 col-end-3" : "col-start-1 col-end-2"} ${className}`}
    />
  );
}
