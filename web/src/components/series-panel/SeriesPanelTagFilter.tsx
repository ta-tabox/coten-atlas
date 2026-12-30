"use client";

/**
 * タグの絞り込みを、折り返して並べるボタンの列で表示する部品を置く。
 *
 * 選んだタグを保持しない。
 * 選んだタグは props で受け取り、押したタグを足し引きした選択は `onSelectedTagsChange` で返す。
 * 並べるタグを数えるのは `@/lib/series/tag-filter` である。
 */

import ReorderList from "@/components/motion/reorder/ReorderList";
import ReorderListItem from "@/components/motion/reorder/ReorderListItem";
import { getToggledTags, type PanelTag } from "@/lib/series/tag-filter";

type SeriesPanelTagFilterProps = {
  /**
   * 押して選べるタグ。
   * 並べる順は配列の順で、数は表示しない。
   */
  tags: PanelTag[];
  /**
   * 絞り込みに使っているタグ。
   * 絞り込んでいなければ空配列。
   */
  selectedTags: string[];
  /** タグが押されたときに押したタグを足し引きした配列を渡して呼ぶ。 */
  onSelectedTagsChange: (tags: string[]) => void;
};

/**
 * `tags` を押せるボタンの列で表示する。
 * タグの並びが変わると、各タグを前の位置から今の位置へ滑らせる。
 */
export default function SeriesPanelTagFilter({
  tags,
  selectedTags,
  onSelectedTagsChange,
}: SeriesPanelTagFilterProps) {
  if (tags.length === 0) {
    return (
      <p className="text-[0.85rem] text-ink-muted">並べるタグはありません。</p>
    );
  }

  return (
    <ReorderList
      aria-label="タグで絞り込む"
      className="flex flex-wrap gap-2 whitespace-nowrap"
    >
      {tags.map(({ tag }) => {
        const isSelected = selectedTags.includes(tag);

        return (
          <ReorderListItem key={tag} itemKey={tag} className="flex-none">
            {/* 選択中のタグを、色だけでなく色以外の見た目でも示す。 */}
            <button
              type="button"
              onClick={() =>
                onSelectedTagsChange(getToggledTags(selectedTags, tag))
              }
              aria-pressed={isSelected}
              className={`relative flex h-7.5 items-center rounded-full border px-3 text-[0.8125rem] touch-area-y max-md:h-8 transition-transform duration-200 ease-tap active:scale-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${isSelected ? "border-active bg-active font-bold text-paper" : "border-rule bg-paper"}`}
            >
              {tag}
            </button>
          </ReorderListItem>
        );
      })}
    </ReorderList>
  );
}
