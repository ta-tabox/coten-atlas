"use client";

/**
 * タグの絞り込みの列を開閉するボタンと絞り込みを解除するボタンを一行に並べ、その下に列を置く部品を置く。
 * 列は `SeriesPanelTagFilterDrawer`、開閉するボタンは `SeriesPanelTagFilterToggle`、解除のボタンは `TagFilterClearButton` が描く。
 */

import { useDelayedPress } from "@/components/motion/use-delayed-press";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelTagFilterDrawer from "@/components/series-panel/SeriesPanelTagFilterDrawer";
import SeriesPanelTagFilterToggle from "@/components/series-panel/SeriesPanelTagFilterToggle";
import TagFilterClearButton from "@/components/series-panel/TagFilterClearButton";

type SeriesPanelTagFilterSectionProps = Pick<
  SeriesListValues,
  | "tags"
  | "selectedTags"
  | "onSelectedTagsChange"
  | "isTagFilterOpen"
  | "onTagFilterOpenChange"
>;

/**
 * 開閉するボタンと、その下に開くタグの絞り込みの列を置く。
 * 絞り込んでいる間だけ、開閉するボタンと同じ行の右端に解除のボタンを出す。
 * タグと解除の押下は、押したときの動きが見えるよう `PRESS_WAIT_MS` 待ってから `onSelectedTagsChange` へ渡す。
 */
export default function SeriesPanelTagFilterSection({
  tags,
  selectedTags,
  onSelectedTagsChange,
  isTagFilterOpen,
  onTagFilterOpenChange,
}: SeriesPanelTagFilterSectionProps) {
  const isFiltering = selectedTags.length > 0;
  // 待っている間に別の押下を受けると古い選択で上書きするので、タグと解除で一つの待ちを使う。
  const { press: changeTagsAfterPress } = useDelayedPress(onSelectedTagsChange);

  return (
    <div className="shrink-0">
      <div className="flex items-center justify-between gap-2 px-frame-inset pb-1 max-md:pt-1">
        <SeriesPanelTagFilterToggle
          isOpen={isTagFilterOpen}
          onOpenChange={onTagFilterOpenChange}
          isFiltering={isFiltering}
        />
        <TagFilterClearButton
          isShown={isFiltering}
          onClear={() => changeTagsAfterPress([])}
        />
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
