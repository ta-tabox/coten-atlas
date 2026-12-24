"use client";

/**
 * タグの絞り込みの列を開閉するボタンを描く部品を置く。
 * 開いているかは保持せず、`isOpen` で受け取り、押した後の開閉を `onOpenChange` で返す。
 */

import type { MouseEvent } from "react";
import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import FilterIcon from "@/components/icons/FilterIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SeriesPanelTagFilterToggleProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** 選んだタグで絞り込んでいるか。 */
  isFiltering: boolean;
  /**
   * true なら、文言と山形を省いて漏斗のアイコンだけを出す。
   * 省けば、「タグで絞り込む」と、開閉を示す山形を出す。
   */
  isCompact?: boolean;
};

/**
 * 「タグで絞り込む」のボタンを描き、押すと開閉を反転して `onOpenChange` を呼び、押した位置から波を出す。
 * 絞り込んでいて列を閉じている間は漏斗の右上に点を付け、列が開けば選んだタグが見えるので点を外す。
 */
export default function SeriesPanelTagFilterToggle({
  isOpen,
  onOpenChange,
  isFiltering,
  isCompact = false,
}: SeriesPanelTagFilterToggleProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onOpenChange(!isOpen);
    startRipple(event);
  }

  return (
    <button
      type="button"
      data-tag-filter-toggle={isCompact ? "compact" : "text"}
      data-filtering={isFiltering}
      aria-expanded={isOpen}
      onClick={press}
      className={`group relative flex flex-none cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-full border border-rule bg-paper text-[0.75rem] font-medium whitespace-nowrap text-point transition-colors duration-150 hover:border-point focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point aria-expanded:bg-point/6 not-hover:aria-expanded:border-point/35 not-hover:data-[filtering=true]:border-point/35 ${isCompact ? "size-8" : "h-7.5 px-2.75"}`}
    >
      {/* 点の有無でボタンの幅と山形の位置が変わらないよう、点は幅を取らずにアイコンの角へ重ねる。 */}
      <span className="relative flex-none">
        <FilterIcon className="size-3.5" />
        {/* 消えるときも縮む動きを見せるため、隠している間も描いたままにする。 */}
        <span
          aria-hidden="true"
          data-tag-filter-dot
          data-shown={isFiltering && !isOpen}
          className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-point ring-[1.5px] ring-paper transition-[opacity,scale] duration-200 ease-tap data-[shown=false]:scale-0 data-[shown=false]:opacity-0 motion-reduce:transition-none"
        />
      </span>
      <span className={isCompact ? "sr-only" : ""}>タグで絞り込む</span>
      {isFiltering && <span className="sr-only">（絞り込み中）</span>}
      {!isCompact && (
        <ChevronDownIcon className="size-4 transition-transform duration-200 ease-tap group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      )}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
