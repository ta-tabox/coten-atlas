"use client";

/**
 * タグの絞り込みの列に、余白と下端の罫線を付けた行の部品を置く。
 * タグの列そのものは `SeriesPanelTagFilter` が描き、この部品は、絞り込みが効かない選択中に列を操作できなくする。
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
>;

/** 余白と下端の罫線の付いた行に、タグの絞り込みの列を置き、選択中は薄くして押せなくする。 */
export default function SeriesPanelTagFilterRow({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isCrossThemeOpen,
  selectedSeriesId,
}: SeriesPanelTagFilterRowProps) {
  return (
    <div className="shrink-0 border-b border-rule px-4 py-2">
      <div
        inert={selectedSeriesId !== null}
        className="transition-opacity duration-200 motion-reduce:transition-none inert:opacity-40"
      >
        {/* モードの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
        <FadeSwap contentKey={isCrossThemeOpen ? "cross-theme" : "on-map"}>
          <SeriesPanelTagFilter
            tags={tags}
            selectedTags={selectedTags}
            onSelectedTagsChange={onSelectedTagsChange}
          />
        </FadeSwap>
      </div>
    </div>
  );
}
