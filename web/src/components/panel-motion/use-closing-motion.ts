"use client";

/**
 * 閉じる操作を受けてから、閉じる動きの時間だけ待って閉じるフックを置く。
 * 動きそのものは持たず、`globals.css` の `--animate-sheet-collapse` と `--animate-panel-out` が持つ。
 */

import { useEffect, useRef, useState } from "react";
import { readReducedMotion } from "@/components/map/reduced-motion";

/**
 * 閉じる動きの時間（ミリ秒）。
 * `globals.css` の `--animate-sheet-collapse` と `--animate-panel-out` の時間と同じ値を持つ。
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
  const [isClosing, setIsClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  function close(): void {
    if (readReducedMotion()) {
      onClosed();

      return;
    }

    if (timer.current !== null) {
      return;
    }

    setIsClosing(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setIsClosing(false);
      onClosed();
    }, CLOSING_MS);
  }

  return { isClosing, close };
}
