"use client";

/**
 * タグの絞り込みを、横へスクロールする一行のボタンの列で表示する部品を置く。
 *
 * 選んだタグを保持しない。
 * 選んだタグは props で受け取り、押したタグを足し引きした選択と解除は `onSelectedTagsChange` で返す。
 * 並べるタグを数えるのは `@/lib/map/tag-filter` である。
 */

import CloseIcon from "@/components/icons/CloseIcon";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
import { useReorderMotion } from "@/components/motion/use-reorder-motion";
import { getToggledTags, type PanelTag } from "@/lib/map/tag-filter";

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
  /** タグが押されたときに押したタグを足し引きした配列を、絞り込みが解除されたときに空配列を渡して呼ぶ。 */
  onSelectedTagsChange: (tags: string[]) => void;
};

/**
 * `tags` を押せるボタンの列で表示する。
 * `selectedTags` が空でなければ、列の先頭に解除のボタンを出す。
 * タグの並びが変わると、各タグを前の位置から今の位置へ滑らせる。
 * 押したタグを足し引きした選択は、押したときの動きが見えるよう `PRESS_WAIT_MS` 待ってから `onSelectedTagsChange` へ渡す。
 *
 * 列は折り返さず横へスクロールするので、タグが増えても高さは変わらない。
 */
export default function SeriesPanelTagFilter({
  tags,
  selectedTags,
  onSelectedTagsChange,
}: SeriesPanelTagFilterProps) {
  // 押したチップが縮む動きを見せてから、絞り込みを変えてタグを並べ替える。
  const { press: changeTagsAfterPress } = useDelayedPress(onSelectedTagsChange);
  const listRef = useReorderMotion<HTMLUListElement>();

  if (tags.length === 0) {
    return (
      <p className="text-[0.85rem] text-ink-muted">並べるタグはありません。</p>
    );
  }

  return (
    <ul
      ref={listRef}
      aria-label="タグで絞り込む"
      data-sheet-horizontal="scroll"
      className="flex gap-1 overflow-x-auto pb-1 whitespace-nowrap"
    >
      {/* 解除は選べるタグと取り違えないよう、枠を持たない文字のボタンにし、タグの列との間を縦の罫線で区切る。 */}
      {selectedTags.length > 0 && (
        <li
          data-reorder-key="clear-tags"
          className="flex flex-none items-center border-r border-rule pr-1"
        >
          <button
            type="button"
            onClick={() => changeTagsAfterPress([])}
            className="flex cursor-pointer items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.8rem] text-link transition-transform duration-200 ease-tap active:scale-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
          >
            <CloseIcon className="size-3.5" />
            絞り込みを解除
          </button>
        </li>
      )}
      {tags.map(({ tag }) => {
        const isSelected = selectedTags.includes(tag);

        return (
          <li key={tag} data-reorder-key={tag} className="flex-none">
            {/* 選択中のタグを、色だけでなく色以外の見た目でも示す。 */}
            <button
              type="button"
              onClick={() =>
                changeTagsAfterPress(getToggledTags(selectedTags, tag))
              }
              aria-pressed={isSelected}
              className={`rounded-full border px-2.5 py-0.5 text-[0.8rem] transition-transform duration-200 ease-tap active:scale-92 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point ${isSelected ? "border-point bg-point font-bold text-paper" : "border-rule bg-paper"}`}
            >
              {tag}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
