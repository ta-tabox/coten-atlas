"use client";

/**
 * 並びが替わると行が前の位置から今の位置へ滑る一覧（`<ul>`）の部品を置く。
 * 行は `ReorderListItem` で描き、何をどの順に並べるかは置く側が決める。
 *
 * `useReorderMotion` を呼ぶのはこの部品だけにする。
 * 動くのは一覧の直下に置いた `ReorderListItem` だけで、別の要素で包んだ行は動かない。
 */

import type { ComponentProps } from "react";
import { useReorderMotion } from "@/components/motion/reorder/use-reorder-motion";

type ReorderListProps = Omit<ComponentProps<"ul">, "ref"> & {
  /**
   * 並びが替わったときに滑らせる行の `itemKey`。
   * 渡すとほかの位置が変わった行は滑らせずに今の位置で現れ、渡さなければすべての行を滑らせる。
   */
  focusKey?: string | null;
};

/**
 * 子の `ReorderListItem` を `<ul>` で並べ、描画のたびに前の描画からの行の位置の変化を動きにする。
 * 子は `ReorderListItem` を直に置き、ほかの要素で包まない。
 */
export default function ReorderList({
  focusKey = null,
  children,
  ...listProps
}: ReorderListProps) {
  const listRef = useReorderMotion<HTMLUListElement>(focusKey);

  return (
    <ul ref={listRef} {...listProps}>
      {children}
    </ul>
  );
}
