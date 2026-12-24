"use client";

/**
 * 地図の上に置く、タグの絞り込みを解除するボタンを描く部品を置く。
 * タグの列を開閉するボタンと同じ行の解除のボタンは `SeriesPanelTagFilterRow` が描き、この部品は、`SeriesPanelTagFilterToggle` のボタンも隠れている間に絞り込み中だと知らせる役を持つ。
 */

import CloseIcon from "@/components/icons/CloseIcon";

type TagFilterClearButtonProps = {
  /** false の間は、透明にして押せなくする。 */
  isShown: boolean;
  onClear: () => void;
};

/**
 * 「絞り込みを解除」のボタンを、透明度を動かしながら出し入れして描く。
 * 枠と影の付いた「シリーズ一覧を開く」のボタンと取り違えないよう、枠を持たせず、`SeriesPanelTagFilterRow` の解除のボタンと同じ文字色にする。
 */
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
      className="flex cursor-pointer items-center gap-1 rounded-full bg-paper/80 px-2.5 py-1 font-body text-[0.8rem] whitespace-nowrap text-link transition-[opacity,visibility,background-color] duration-200 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none"
    >
      <CloseIcon className="size-3.5" />
      絞り込みを解除
    </button>
  );
}
