"use client";

/**
 * 閉じる操作を受けてから、閉じる動きの時間だけ待って閉じるフックを置く。
 * 動きそのものは持たず、`globals.css` の `--animate-sheet-collapse` と `--animate-panel-out` が持つ。
 * 待つ仕組みは持たず、`@/components/press-ripple/use-delayed-press` が持つ。
 */

import { useDelayedPress } from "@/components/press-ripple/use-delayed-press";

/**
 * 閉じる動きの時間（ミリ秒）。
 * `globals.css` の `--duration-close` と同じ値を持ち、一致は `tests/panel-motion.test.ts` が確かめる。
 */
export const CLOSING_MS = 160;

/**
 * 閉じる動きの途中か（`isClosing`）と、閉じる動きを始めて `CLOSING_MS` 後に `onClosed` を呼ぶ関数（`close`）を返す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、待たずに `onClosed` を呼ぶ。
 * 閉じる動きの途中でアンマウントされたら、`onClosed` を呼ばない。
 */
export function useClosingMotion(onClosed: () => void): {
  isClosing: boolean;
  close: () => void;
} {
  const { isWaiting, press } = useDelayedPress<void>(onClosed, CLOSING_MS);

  return { isClosing: isWaiting, close: () => press() };
}
