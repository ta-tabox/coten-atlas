"use client";

/**
 * 選択が無い間はタグの絞り込みの行を、選択中は絞り込みが止まっていることの一文を出す部品を置く。
 * タグの絞り込みの行そのものは持たず、`SeriesPanelTagFilterRow` が描く。
 */

import type { ComponentProps } from "react";
import FadeSwap from "@/components/motion/FadeSwap";
import SeriesPanelTagFilterRow from "@/components/series-panel/SeriesPanelTagFilterRow";

/**
 * 選択（`selectedSeriesId`）が無ければタグの絞り込みの行を描き、選択中は行を隠す。
 * 隠している間は、絞り込みに使うタグ（`selectedTags`）があるときだけ、選択を解除すると絞り込みが戻ることを一文で知らせる。
 */
export default function SeriesPanelTagFilterSwitch(
  props: ComponentProps<typeof SeriesPanelTagFilterRow>,
) {
  const isSelected = props.selectedSeriesId !== null;
  const noteKey = props.selectedTags.length > 0 ? "paused-note" : null;

  return (
    <FadeSwap contentKey={isSelected ? noteKey : "filter"} className="shrink-0">
      {isSelected ? (
        <p className="border-b border-rule px-4 py-2 text-[0.8125rem] text-ink-muted">
          タグの絞り込みは、選択を解除すると戻ります。
        </p>
      ) : (
        <SeriesPanelTagFilterRow {...props} />
      )}
    </FadeSwap>
  );
}
