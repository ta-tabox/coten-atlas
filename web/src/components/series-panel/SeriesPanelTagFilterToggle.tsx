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
 * 絞り込んでいる間は、右上の角に点を付ける。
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
    <span className="relative flex flex-none">
      <button
        type="button"
        data-tag-filter-toggle={isCompact ? "compact" : "text"}
        aria-expanded={isOpen}
        onClick={press}
        className={`group relative flex cursor-pointer items-center justify-center gap-1.5 overflow-hidden rounded-full border border-rule bg-paper text-[0.75rem] font-medium whitespace-nowrap text-point transition-colors duration-150 hover:border-point focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point ${isCompact ? "size-7.5" : "h-6.5 px-3"}`}
      >
        <FilterIcon className="size-3.5" />
        <span className={isCompact ? "sr-only" : ""}>タグで絞り込む</span>
        {isFiltering && <span className="sr-only">（絞り込み中）</span>}
        {!isCompact && (
          <ChevronDownIcon className="size-4 transition-transform duration-200 ease-tap group-aria-expanded:rotate-180 motion-reduce:transition-none" />
        )}
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
      {/* ボタンは波を枠の中に収めるためにはみ出しを隠すので、角に重なる点はボタンの外に置く。 */}
      {isFiltering && (
        <span
          aria-hidden="true"
          data-tag-filter-dot
          className="pointer-events-none absolute top-0 right-0.5 size-2 rounded-full bg-point ring-2 ring-paper"
        />
      )}
    </span>
  );
}
