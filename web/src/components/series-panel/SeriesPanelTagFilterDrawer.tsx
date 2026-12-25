"use client";

/**
 * タグの絞り込みの列を、高さを動かして開閉する枠に入れて描く部品を置く。
 * 開閉するボタンは `SeriesPanelTagFilterToggle` が描き、開閉の動きは `globals.css` の `[data-tag-filter-drawer]` が持つ。
 */

import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";

type SeriesPanelTagFilterDrawerProps = Pick<
  SeriesListValues,
  "tags" | "selectedTags" | "onSelectedTagsChange" | "isCrossThemeOpen"
> & {
  isOpen: boolean;
};

/**
 * タグの絞り込みの列を枠に入れて描き、閉じている間は高さを 0 にして操作できなくする。
 * 閉じる動きの間もタグが見えるよう、閉じていても列を描いたままにする。
 */
export default function SeriesPanelTagFilterDrawer({
  isOpen,
  isCrossThemeOpen,
  ...filter
}: SeriesPanelTagFilterDrawerProps) {
  return (
    <div data-tag-filter-drawer data-open={isOpen} inert={!isOpen}>
      <div className="min-h-0 overflow-hidden">
        <div className="px-4 pt-1 pb-2">
          {/* モードの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
          <SeriesPanelTagFilter
            key={isCrossThemeOpen ? "cross-theme" : "on-map"}
            {...filter}
          />
        </div>
      </div>
    </div>
  );
}
