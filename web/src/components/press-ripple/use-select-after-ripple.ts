"use client";

/**
 * 押した後に、波が見える間だけ選択を待たせるフックを置く。
 * 波そのものは持たず、`@/components/press-ripple/use-press-ripple` と `PressRipple` が持つ。
 */

import { useEffect, useRef } from "react";
import { readReducedMotion } from "@/components/map/reduced-motion";

/**
 * 押してから選択を移すまで待つ時間（ミリ秒）。
 * 選択が移ると押した行が画面から消えるので、その前に波と山形の動きが見える長さにする。
 */
export const PRESS_WAIT_MS = 300;

/**
 * `onSelect` を `PRESS_WAIT_MS` 待ってから呼ぶ関数を返す。
 * 返す関数は、待っている選択があれば何もせず false を、無ければ待ちを始めて true を返す。
 *
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では待たずに呼ぶ。
 * 呼んだ部品がアンマウントされたら、待っている `onSelect` を呼ばない。
 */
export function useSelectAfterRipple(
  onSelect: (seriesId: string) => void,
): (seriesId: string) => boolean {
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pendingTimer.current !== null) {
        clearTimeout(pendingTimer.current);
      }
    },
    [],
  );

  return (seriesId: string) => {
    if (pendingTimer.current !== null) {
      return false;
    }

    if (readReducedMotion()) {
      onSelect(seriesId);

      return true;
    }

    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      onSelect(seriesId);
    }, PRESS_WAIT_MS);

    return true;
  };
}
