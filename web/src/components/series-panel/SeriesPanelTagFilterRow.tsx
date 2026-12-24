"use client";

/**
 * タグの絞り込みの列を開閉するボタンと絞り込みを解除するボタンを一行に並べ、その下に列を置く部品を置く。
 * 列は `SeriesPanelTagFilterDrawer`、開閉するボタンは `SeriesPanelTagFilterToggle` が描き、この部品は、絞り込みが効かない選択中にすべてを操作できなくする。
 */

import CloseIcon from "@/components/icons/CloseIcon";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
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
  isCrossThemeOpen,
  selectedSeriesId,
}: SeriesPanelTagFilterRowProps) {
  const isFiltering = selectedTags.length > 0;
  // 待っている間に別の押下を受けると古い選択で上書きするので、タグと解除で一つの待ちを使う。
  const { press: changeTagsAfterPress } = useDelayedPress(onSelectedTagsChange);

  return (
    <div className="shrink-0">
      <div
        inert={selectedSeriesId !== null}
        className={`transition-opacity duration-200 motion-reduce:transition-none ${selectedSeriesId === null ? "" : "opacity-40"}`}
      >
        <div className="flex items-center justify-between gap-2 px-4 pb-1">
          <SeriesPanelTagFilterToggle
            isOpen={isTagFilterOpen}
            onOpenChange={onTagFilterOpenChange}
            isFiltering={isFiltering}
          />
          {isFiltering && (
            <button
              type="button"
              onClick={() => changeTagsAfterPress([])}
              className="flex flex-none cursor-pointer items-center gap-0.5 rounded-full py-0.5 text-[0.8rem] whitespace-nowrap text-link transition-transform duration-200 ease-tap active:scale-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
            >
              <CloseIcon className="size-3.5" />
              絞り込みを解除
            </button>
          )}
        </div>
        <SeriesPanelTagFilterDrawer
          isOpen={isTagFilterOpen}
          tags={tags}
          selectedTags={selectedTags}
          onSelectedTagsChange={changeTagsAfterPress}
          isCrossThemeOpen={isCrossThemeOpen}
        />
      </div>
    </div>
  );
}
