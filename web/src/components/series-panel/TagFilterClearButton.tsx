"use client";

/**
 * タグの絞り込みを解除するボタンを描く部品を置く。
 * いつ出すかと、押下を解除へ反映するまでの待ちは持たず、使う側が決める。
 */

import CloseIcon from "@/components/icons/CloseIcon";

type TagFilterClearButtonProps = {
  /** false の間は、透明にして押せなくする。 */
  isShown: boolean;
  onClear: () => void;
  /**
   * true なら、地図に重ねても文字が読めるよう、半透明の白い地を付ける。
   * 省けば、文字とアイコンだけを出す。
   */
  hasBackdrop?: boolean;
};

/**
 * 「絞り込みを解除」のボタンを、透明度を動かしながら出し入れして描く。
 * 開閉のボタンやタグと取り違えないよう、`Button` を使わず、グレーの地も枠も付けない。
 */
export default function TagFilterClearButton({
  isShown,
  onClear,
  hasBackdrop = false,
}: TagFilterClearButtonProps) {
  return (
    <button
      type="button"
      data-tag-filter-clear={hasBackdrop ? "backdrop" : "plain"}
      data-open={isShown}
      onClick={onClear}
      className={`flex flex-none cursor-pointer items-center rounded-full font-body text-[0.8rem] whitespace-nowrap text-link transition-[opacity,visibility,background-color,scale] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none ${hasBackdrop ? "gap-1 bg-paper/80 px-2.5 py-1 hover:bg-paper" : "gap-0.5 py-0.5 ease-tap active:scale-92"}`}
    >
      <CloseIcon className="size-3.5" />
      絞り込みを解除
    </button>
  );
}
