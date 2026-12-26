"use client";

/**
 * 閉じる操作を受けてから、枠の閉じる動きが終わるのを待って閉じるフックを置く。
 * 閉じると呼び出し側が部品ごと取り除く枠が使い、出すかの値を先に変えてよい枠は `usePresenceMotion` を使う。
 * 動きそのものは持たず、枠に付ける CSS の動きが持つ。
 *
 * 例: 重なった代表点の候補の吹き出しの外を押すと `isClosing` が true になって吹き出しが縮み、縮み終えた `animationend` で `onClosed` を呼ぶ。
 * 動きの長さは CSS だけが持ち、このフックは時間を数えない。
 */

import { type AnimationEvent, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

/**
 * 閉じる動きの途中か（`isClosing`）と、閉じる動きを始める関数（`close`）と、枠の `onAnimationEnd` に渡す関数（`finishClosing`）を返す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、`close` が待たずに `onClosed` を呼ぶ。
 *
 * 枠の中の要素（波など）の動きの終わりも枠へ伝わるので、`finishClosing` は枠そのものの動きの終わりだけを受ける。
 */
export function useClosingMotion(onClosed: () => void): {
  isClosing: boolean;
  close: () => void;
  finishClosing: (event: AnimationEvent<HTMLElement>) => void;
} {
  const [isClosing, setIsClosing] = useState(false);

  function close(): void {
    if (readReducedMotion()) {
      onClosed();

      return;
    }

    setIsClosing(true);
  }

  function finishClosing(event: AnimationEvent<HTMLElement>): void {
    if (!isClosing || event.target !== event.currentTarget) {
      return;
    }

    setIsClosing(false);
    onClosed();
  }

  return { isClosing, close, finishClosing };
}
