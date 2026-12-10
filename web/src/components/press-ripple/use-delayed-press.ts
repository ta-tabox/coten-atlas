"use client";

/**
 * 押した後に、押したときの動きが見える間だけ、押した結果の反映を待たせるフックを置く。
 * 動きそのものは持たず、波は `@/components/press-ripple/use-press-ripple` と `PressRipple` が、チップの縮みはチップの部品が持つ。
 */

import { useEffect, useRef, useState } from "react";
import { readReducedMotion } from "@/components/map/reduced-motion";

/**
 * 押してから結果を反映するまで待つ時間（ミリ秒）。
 * 反映すると押した行が画面から消えるか並びが変わるので、その前に押したときの動きが見える長さにする。
 */
export const PRESS_WAIT_MS = 300;

/**
 * 押した結果を反映する関数（`onPress`）を、`waitMs` 待ってから呼ぶ関数（`press`）と、待っている途中か（`isWaiting`）を返す。
 * `press` は、待っている途中なら何もせず false を、待っていなければ待ちを始めて true を返す。
 *
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では待たずに呼び、`isWaiting` は false のままにする。
 * 呼んだ部品がアンマウントされたら、待っている `onPress` を呼ばない。
 */
export function useDelayedPress<T>(
  onPress: (value: T) => void,
  waitMs: number = PRESS_WAIT_MS,
): { isWaiting: boolean; press: (value: T) => boolean } {
  const [isWaiting, setIsWaiting] = useState(false);
  const pendingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pendingTimer.current !== null) {
        clearTimeout(pendingTimer.current);
      }
    },
    [],
  );

  function press(value: T): boolean {
    if (pendingTimer.current !== null) {
      return false;
    }

    if (readReducedMotion()) {
      onPress(value);

      return true;
    }

    setIsWaiting(true);
    pendingTimer.current = setTimeout(() => {
      pendingTimer.current = null;
      setIsWaiting(false);
      onPress(value);
    }, waitMs);

    return true;
  }

  return { isWaiting, press };
}
