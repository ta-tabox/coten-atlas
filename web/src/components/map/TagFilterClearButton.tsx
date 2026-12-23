"use client";

/**
 * 地図の上に置く、タグの絞り込みを解除するボタンを描く部品を置く。
 * タグを選ぶ列の中に並ぶ解除のボタンは `SeriesPanelTagFilter` が描き、この部品は、その列が見えない間に絞り込み中だと知らせる役を持つ。
 */

import CloseIcon from "@/components/icons/CloseIcon";

type TagFilterClearButtonProps = {
  /** false の間は、透明にして押せなくする。 */
  isShown: boolean;
  onClear: () => void;
};

/** 「絞り込みを解除」のボタンを、透明度を動かしながら出し入れして描く。 */
export default function TagFilterClearButton({
  isShown,
  onClear,
}: TagFilterClearButtonProps) {
  return (
    <button
      type="button"
      data-tag-filter-clear
      data-open={isShown}
      onClick={onClear}
      className="flex cursor-pointer items-center gap-1 rounded-full border border-rule bg-paper px-3 py-1.5 font-body text-[0.8125rem] whitespace-nowrap text-ink-muted shadow-sm transition-[opacity,visibility] duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none"
    >
      <CloseIcon className="size-3.5" />
      絞り込みを解除
    </button>
  );
}
