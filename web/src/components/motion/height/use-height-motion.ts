"use client";

/**
 * 中身が替わって要素の高さが変わったときに、前の高さから今の高さへ伸び縮みさせるフックを置く。
 * 中身の動きは持たず、中身を描く部品が決める。
 */

import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { REORDER_MS } from "@/components/motion/reorder/use-reorder-motion";
import { EASE_TAP } from "@/lib/motion/tokens";

/** 動いていない間に測った要素の高さと、測ったときの画面の大きさ（px）。 */
type Measurement = {
  height: number;
  viewportWidth: number;
  viewportHeight: number;
};

/**
 * `element` の高さと画面の大きさを測る。
 * 非表示の間は高さが 0 と測られるので、null を返す。
 */
function measure(element: HTMLElement): Measurement | null {
  const height = element.offsetHeight;

  return height === 0
    ? null
    : {
        height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      };
}

/**
 * 高さが `height`（px）のときのキーフレームを返す。
 * 伸びる途中の要素に収まらない中身がスクロールバーを出さないよう、動く間だけ `--scroll-overflow` で中のスクロールの枠も止める。
 */
function toKeyframe(height: number): Keyframe {
  return {
    height: `${height}px`,
    overflow: "hidden",
    "--scroll-overflow": "hidden",
  };
}

/** 2 つの測定が、同じ大きさの画面で測ったものかを返す。 */
function isSameViewport(before: Measurement, current: Measurement): boolean {
  return (
    before.viewportWidth === current.viewportWidth &&
    before.viewportHeight === current.viewportHeight
  );
}

/**
 * `animation` が動きの途中なら止めて、止める前に見えていた高さ（px）と、止めなかったときと同じ進み具合で動かし直す関数を返す。
 * 動きの途中でなければ null を返す。
 */
function stopAnimation(
  element: HTMLElement,
  animation: Animation | null,
): { visibleHeight: number; resume: () => void } | null {
  if (animation?.playState !== "running") {
    return null;
  }

  const visibleHeight = element.offsetHeight;
  const { startTime } = animation;

  animation.cancel();

  return {
    visibleHeight,
    resume: () => {
      animation.play();

      // 再生した位置のほうを戻すと、再生が次のフレームから始まり、地図の移動中のように毎フレーム描き直す間は動きが進まない。
      // 始まる前に止めた動きは、始まった時刻を持たない。
      if (startTime !== null) {
        animation.startTime = startTime;
      }
    },
  };
}

/**
 * 高さを動かす要素に付ける ref を返す。
 * 動きの途中で高さがまた変わると、そのとき見えている高さから動かし直す。
 * 一覧の行の並び替えと同時に終わるよう、時間とイージングは並び替えの動きに揃える。
 *
 * 最初の描画・非表示から戻った描画・画面の大きさが変わった描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export function useHeightMotion<T extends HTMLElement>(): RefObject<T | null> {
  const elementRef = useRef<T>(null);
  const lastMeasurement = useRef<Measurement | null>(null);
  const animation = useRef<Animation | null>(null);

  // タグの絞り込みの列の開閉のように、描画の合間に CSS の動きで変わった高さも覚え、次の描画で古い高さへ戻さない。
  useEffect(() => {
    const element = elementRef.current;

    // jsdom は `ResizeObserver` を持たない。
    if (element === null || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      // このフックが動かしている間の高さは、中身に合う高さでない。
      if (animation.current?.playState !== "running") {
        lastMeasurement.current = measure(element);
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // 画面に出る前に前の高さへ戻すので、`useEffect` でなく `useLayoutEffect` で走らせる。
  useLayoutEffect(() => {
    const element = elementRef.current;

    if (element === null) {
      return;
    }

    // 動きの途中は動いている高さが測られるので、中身に合う高さは動きを止めてから測る。
    const stopped = stopAnimation(element, animation.current);
    const before = lastMeasurement.current;
    const current = measure(element);

    lastMeasurement.current = current;

    if (
      before === null ||
      current === null ||
      !isSameViewport(before, current) ||
      readReducedMotion()
    ) {
      return;
    }

    if (before.height === current.height) {
      // 高さに関わらない描画では、止めた動きを、始まった時刻を変えずに再生する。
      stopped?.resume();

      return;
    }

    // jsdom の要素は `animate` を持たない。
    animation.current =
      element.animate?.(
        [
          toKeyframe(stopped?.visibleHeight ?? before.height),
          toKeyframe(current.height),
        ],
        { duration: REORDER_MS, easing: EASE_TAP },
      ) ?? null;
  });

  return elementRef;
}
