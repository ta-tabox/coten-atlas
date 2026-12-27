"use client";

/**
 * 消える動きの間も中身を描けるよう、中身が無くなっても最後の中身を返すフックを置く。
 * 例: 選択が外れて詳細カードの中身が null になっても、直前まで出していたカードを返す。
 *
 * 動きが終わって中身を取り除く時期は持たず、中身を囲む枠の部品が決める。
 */

import { type ReactNode, useLayoutEffect, useRef } from "react";

/** `children` を返し、`children` が null なら、最後に受け取った null でない中身を返す。 */
export function useLastChildren(children: ReactNode | null): ReactNode | null {
  const lastChildren = useRef(children);

  useLayoutEffect(() => {
    if (children !== null) {
      lastChildren.current = children;
    }
  });

  return children ?? lastChildren.current;
}
