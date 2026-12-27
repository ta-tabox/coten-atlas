/**
 * `ReorderList` の行（`<li>`）の部品を置く。
 * 行の中身と見た目は置く側が渡す。
 */

import type { ComponentProps } from "react";
import { REORDER_KEY_ATTRIBUTE } from "@/components/motion/reorder/use-reorder-motion";

type ReorderListItemProps = Omit<ComponentProps<"li">, "ref"> & {
  /**
   * 並びの中で行を見分ける値。
   * 同じ値の行が二つあると片方の行が並び替えで動かなくなるので、並びの中で重ならないものにする。
   * React の `key` にも同じ値を渡す。
   */
  itemKey: string;
};

/** 行を、`ReorderList` が並びの前後で見分けられる `<li>` で描く。 */
export default function ReorderListItem({
  itemKey,
  ...itemProps
}: ReorderListItemProps) {
  return <li {...{ [REORDER_KEY_ATTRIBUTE]: itemKey }} {...itemProps} />;
}
