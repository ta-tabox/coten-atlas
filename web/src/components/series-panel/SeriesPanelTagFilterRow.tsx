"use client";

/**
 * タグの絞り込みの列に、余白と下端の罫線を付けた行の部品を置く。
 * タグの列そのものは `SeriesPanelTagFilter` が描き、この部品は、絞り込みが効かない選択中に、列を操作できなくするか、列の代わりに絞り込みが止まっていることの一文を出す。
 */

import FadeSwap from "@/components/motion/FadeSwap";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";

type SeriesPanelTagFilterRowProps = Pick<
  SeriesListValues,
  | "tags"
  | "selectedTags"
  | "onSelectedTagsChange"
  | "isCrossThemeOpen"
  | "selectedSeriesId"
> & {
  /**
   * true なら、選択中は列を隠し、`selectedTags` が空でないときだけ、絞り込みが止まっていることの一文を出す。
   * 省くと、選択中も列を薄くして残す。
   */
  isHiddenOnSelection?: boolean;
};

/**
 * 余白と下端の罫線の付いた行に、タグの絞り込みの列を置く。
 * 選択中は、`isHiddenOnSelection` が false なら列を薄くして押せなくし、true なら列を一文に替えるか、行ごと消す。
 */
export default function SeriesPanelTagFilterRow({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isCrossThemeOpen,
  selectedSeriesId,
  isHiddenOnSelection = false,
}: SeriesPanelTagFilterRowProps) {
  const isSelected = selectedSeriesId !== null;
  const isHidden = isSelected && isHiddenOnSelection;
  const mode = isCrossThemeOpen ? "cross-theme" : "on-map";
  const pausedNote = selectedTags.length > 0 ? "paused" : null;

  return (
    <FadeSwap
      contentKey={isHidden ? pausedNote : "filter"}
      className="shrink-0 border-b border-rule px-4 py-2"
    >
      {isHidden ? (
        <p className="text-[0.8125rem] text-ink-muted">
          タグの絞り込みは、選択を解除すると戻ります。
        </p>
      ) : (
        <div
          inert={isSelected}
          className="transition-opacity duration-200 motion-reduce:transition-none inert:opacity-40"
        >
          {/* モードの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
          <FadeSwap contentKey={mode}>
            <SeriesPanelTagFilter
              tags={tags}
              selectedTags={selectedTags}
              onSelectedTagsChange={onSelectedTagsChange}
            />
          </FadeSwap>
        </div>
      )}
    </FadeSwap>
  );
}
