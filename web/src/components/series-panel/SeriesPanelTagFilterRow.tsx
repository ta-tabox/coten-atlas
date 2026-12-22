"use client";

/**
 * タグの絞り込みの列を、一覧の上に罫線で区切って置く行の部品を置く。
 * タグの列そのものは `SeriesPanelTagFilter` が、行の下に並べるシリーズは `SeriesPanelBody` が描く。
 */

import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";

type SeriesPanelTagFilterRowProps = Pick<
  SeriesListValues,
  "tags" | "selectedTags" | "onSelectedTagsChange" | "isCrossThemeOpen"
>;

/** 余白と下端の罫線の付いた行に、タグの絞り込みの列を置く。 */
export default function SeriesPanelTagFilterRow({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isCrossThemeOpen,
}: SeriesPanelTagFilterRowProps) {
  return (
    <div className="shrink-0 border-b border-rule px-4 py-2">
      {/* モードの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
      <SeriesPanelTagFilter
        key={isCrossThemeOpen ? "cross-theme" : "on-map"}
        tags={tags}
        selectedTags={selectedTags}
        onSelectedTagsChange={onSelectedTagsChange}
      />
    </div>
  );
}
