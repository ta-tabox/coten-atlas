"use client";

/**
 * 選択が無い間はタグの絞り込みの区画を、選択中は絞り込みが止まっていることの一文を出す部品を置く。
 * タグの絞り込みの区画そのものは持たず、`SeriesPanelTagFilterSection` が描く。
 */

import type { ComponentProps } from "react";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilterSection from "@/components/series-panel/SeriesPanelTagFilterSection";

/**
 * 選択（`selectedSeriesId`）が無ければタグの絞り込みの区画を描き、選択中は区画を隠す。
 * 隠している間は、絞り込みに使うタグ（`selectedTags`）があるときだけ、選択を解除すると絞り込みが戻ることを一文で知らせる。
 */
export default function SeriesPanelTagFilterSwitch(
  props: ComponentProps<typeof SeriesPanelTagFilterSection> &
    Pick<SeriesListValues, "selectedSeriesId">,
) {
  if (props.selectedSeriesId === null) {
    return <SeriesPanelTagFilterSection {...props} />;
  }

  if (props.selectedTags.length === 0) {
    return null;
  }

  return (
    <p className="shrink-0 px-frame-inset pb-2 text-[0.8125rem] text-ink-muted">
      タグの絞り込みは、選択を解除すると戻ります。
    </p>
  );
}
