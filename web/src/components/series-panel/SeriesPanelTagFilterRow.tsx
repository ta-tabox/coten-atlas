"use client";

/**
 * タグの絞り込みの列を開閉するボタンと絞り込みを解除するボタンを一行に並べ、その下に列を置く部品を置く。
 * 列は `SeriesPanelTagFilterDrawer`、開閉するボタンは `SeriesPanelTagFilterToggle`、解除のボタンは `TagFilterClearButton` が描き、この部品は、絞り込みが効かない選択中にすべてを操作できなくする。
 */

import { useDelayedPress } from "@/components/motion/use-delayed-press";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilterDrawer from "@/components/series-panel/SeriesPanelTagFilterDrawer";
import SeriesPanelTagFilterToggle from "@/components/series-panel/SeriesPanelTagFilterToggle";
import TagFilterClearButton from "@/components/series-panel/TagFilterClearButton";

type SeriesPanelTagFilterRowProps = Pick<
  SeriesListValues,
  | "tags"
  | "selectedTags"
  | "onSelectedTagsChange"
  | "isTagFilterOpen"
  | "onTagFilterOpenChange"
  | "selectedSeriesId"
>;

/**
 * 開閉するボタンと、その下に開くタグの絞り込みの列を置き、選択中は薄くして押せなくする。
 * 絞り込んでいる間だけ、開閉するボタンと同じ行の右端に解除のボタンを出す。
 * タグと解除の押下は、押したときの動きが見えるよう `PRESS_WAIT_MS` 待ってから `onSelectedTagsChange` へ渡す。
 */
export default function SeriesPanelTagFilterRow({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isTagFilterOpen,
  onTagFilterOpenChange,
  selectedSeriesId,
}: SeriesPanelTagFilterRowProps) {
  const isFiltering = selectedTags.length > 0;
  // 待っている間に別の押下を受けると古い選択で上書きするので、タグと解除で一つの待ちを使う。
  const { press: changeTagsAfterPress } = useDelayedPress(onSelectedTagsChange);

  return (
    <div
      inert={selectedSeriesId !== null}
      className={`shrink-0 transition-opacity duration-200 motion-reduce:transition-none ${selectedSeriesId === null ? "" : "opacity-40"}`}
    >
      <div className="flex items-center justify-between gap-2 px-4 pb-1">
        <SeriesPanelTagFilterToggle
          isOpen={isTagFilterOpen}
          onOpenChange={onTagFilterOpenChange}
          isFiltering={isFiltering}
        />
        {/* 地の無い間も文字の右端が下の列の右端に揃うよう、ボタンの横の余白の分だけ右へ出す。 */}
        <div className="-mr-2.5">
          <TagFilterClearButton
            isShown={isFiltering}
            onClear={() => changeTagsAfterPress([])}
          />
        </div>
      </div>
      <SeriesPanelTagFilterDrawer
        isOpen={isTagFilterOpen}
        tags={tags}
        selectedTags={selectedTags}
        onSelectedTagsChange={changeTagsAfterPress}
      />
    </div>
  );
}
