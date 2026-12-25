"use client";

/**
 * 二つから一つを選ぶ切り替えの、選んでいる側の白い背景を描き、選び直すと前の側から左右に滑らせる部品を置く。
 * ボタンと、ボタンを並べる枠は `Toggle` が持つ。
 */

import { useLayoutEffect, useRef } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

/** 親の中での背景の左端と幅（px）。 */
type BackgroundSpan = { left: number; width: number };

type ToggleBackgroundProps = {
  /** 2 列目の側を選んでいるか。 */
  isSecondSelected: boolean;
  /** 背景の角の丸み。 */
  className: string;
};

/**
 * 2 列 1 行のグリッドの、選んでいる側の列いっぱいに白い背景を描く。
 * 背景は `z-index` が負なので、親は `relative isolate grid` を持ち、背景をボタンの文字の奥、親の背景の手前に留める。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export default function ToggleBackground({
  isSecondSelected,
  className,
}: ToggleBackgroundProps) {
  const backgroundRef = useRef<HTMLSpanElement>(null);
  const lastSpan = useRef<BackgroundSpan | null>(null);
  const animation = useRef<Animation | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: 背景の位置は、選んでいる側が変わったときだけ変わる。
  useLayoutEffect(() => {
    // 滑っている途中の背景は幅も動いているので、動きを止めてから測る。
    animation.current?.cancel();

    const background = backgroundRef.current;

    // 非表示の祖先を持つ間は位置も幅も 0 と測られるので、前の位置として残さない。
    if (background === null || background.offsetWidth === 0) {
      return;
    }

    const before = lastSpan.current;
    const span = { left: background.offsetLeft, width: background.offsetWidth };

    lastSpan.current = span;

    if (before === null || before.left === span.left || readReducedMotion()) {
      return;
    }

    animation.current = background.animate(
      [
        {
          transform: `translateX(${before.left - span.left}px)`,
          width: `${before.width}px`,
        },
        { transform: "none", width: `${span.width}px` },
      ],
      {
        duration: MOTION_TOKENS["duration-release"],
        easing: "ease-in-out",
      },
    );
  }, [isSecondSelected]);

  return (
    <span
      ref={backgroundRef}
      aria-hidden="true"
      data-toggle-background
      className={`absolute inset-0 -z-1 row-start-1 row-end-2 bg-paper shadow-sm ${isSecondSelected ? "col-start-2 col-end-3" : "col-start-1 col-end-2"} ${className}`}
    />
  );
}
