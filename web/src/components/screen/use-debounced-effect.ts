"use client";

/**
 * 依存の値が変わってから一定時間変わらなかったときにだけ、副作用を 1 回走らせるフックを置く。
 * 副作用の中身は持たず、呼び出し側が渡す。
 */

import { type DependencyList, useEffect, useRef } from "react";

/**
 * `deps` が最後に変わってから `delayMs` ミリ秒後に、`effect` を 1 回呼ぶ。
 * `delayMs` の間に `deps` が変わるか、コンポーネントが unmount されると、待っている呼び出しを取り消す。
 * `effect` は呼ぶ時点の最新のものを使い、`deps` に入れなくてよい。
 */
export function useDebouncedEffect(
  effect: () => void,
  delayMs: number,
  deps: DependencyList,
): void {
  const latestEffect = useRef(effect);

  latestEffect.current = effect;

  useEffect(() => {
    const timer = setTimeout(() => latestEffect.current(), delayMs);

    return () => clearTimeout(timer);
  }, [delayMs, ...deps]);
}
