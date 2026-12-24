"use client";

/**
 * タグの絞り込みの列を開閉するボタンの下に列を並べ、下端に罫線を付けた部品を置く。
 * 列は `SeriesPanelTagFilterDrawer`、ボタンは `SeriesPanelTagFilterToggle` が描き、この部品は、絞り込みが効かない選択中にどちらも操作できなくする。
 */

import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilterDrawer from "@/components/series-panel/SeriesPanelTagFilterDrawer";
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

/** 開閉するボタンと、その下に開くタグの絞り込みの列を置き、選択中は薄くして押せなくする。 */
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
    <div className="shrink-0 border-b border-rule">
      <div
        inert={selectedSeriesId !== null}
        className={`transition-opacity duration-200 motion-reduce:transition-none ${selectedSeriesId === null ? "" : "opacity-40"}`}
      >
        {/* 押したときに色が付く範囲はボタンの左の余白まで広がるので、その余白の分だけ左へ出し、文言をタグの列の左端に揃える。 */}
        <div className="px-1 pb-2">
          <SeriesPanelTagFilterToggle
            isOpen={isTagFilterOpen}
            onOpenChange={onTagFilterOpenChange}
            selectedCount={selectedTags.length}
          />
        </div>
        <SeriesPanelTagFilterDrawer
          isOpen={isTagFilterOpen}
          tags={tags}
          selectedTags={selectedTags}
          onSelectedTagsChange={onSelectedTagsChange}
          isCrossThemeOpen={isCrossThemeOpen}
        />
      </div>
    </div>
  );
}
