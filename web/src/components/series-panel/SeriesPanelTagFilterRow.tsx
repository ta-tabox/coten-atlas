"use client";

/**
 * タグの絞り込みの列と、列を開閉するボタンに、余白と下端の罫線を付けた行の部品を置く。
 * タグの列そのものは `SeriesPanelTagFilter`、ボタンは `SeriesPanelTagFilterToggle` が描き、この部品は、開いている間だけ列を描き、絞り込みが効かない選択中に行を操作できなくする。
 */

import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";
import SeriesPanelTagFilterToggle from "@/components/series-panel/SeriesPanelTagFilterToggle";

type SeriesPanelTagFilterRowProps = Pick<
  SeriesListValues,
  | "tags"
  | "selectedTags"
  | "onSelectedTagsChange"
  | "isTagFilterOpen"
  | "onTagFilterOpenChange"
  | "isCrossThemeOpen"
  | "selectedSeriesId"
>;

/** 余白と下端の罫線の付いた行に、開閉するボタンと、開いていればその下にタグの絞り込みの列を置き、選択中は薄くして押せなくする。 */
export default function SeriesPanelTagFilterRow({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isTagFilterOpen,
  onTagFilterOpenChange,
  isCrossThemeOpen,
  selectedSeriesId,
}: SeriesPanelTagFilterRowProps) {
  return (
    <div className="shrink-0 border-b border-rule px-4 py-2">
      <div
        inert={selectedSeriesId !== null}
        className="transition-opacity duration-200 motion-reduce:transition-none inert:opacity-40"
      >
        <SeriesPanelTagFilterToggle
          isOpen={isTagFilterOpen}
          onOpenChange={onTagFilterOpenChange}
          selectedCount={selectedTags.length}
        />
        {isTagFilterOpen && (
          <div className="animate-panel-in pt-2 motion-reduce:animate-none">
            {/* モードの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
            <SeriesPanelTagFilter
              key={isCrossThemeOpen ? "cross-theme" : "on-map"}
              tags={tags}
              selectedTags={selectedTags}
              onSelectedTagsChange={onSelectedTagsChange}
            />
          </div>
        )}
      </div>
    </div>
  );
}
