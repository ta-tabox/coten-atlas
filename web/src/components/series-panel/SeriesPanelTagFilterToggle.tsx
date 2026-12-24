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
  /** 絞り込みに使っているタグの数。 */
  selectedCount: number;
  /**
   * true なら、常に見える丸い枠の中に「タグ」だけを出し、山形を省く。
   * 省けば、枠を付けずに「タグで絞り込む」と、開閉を示す山形を出す。
   */
  isCompact?: boolean;
};

/**
 * 「タグで絞り込む」のボタンを描き、押すと開閉を反転して `onOpenChange` を呼び、押した位置から波を出す。
 * 選んだタグがあれば、絞り込み中だと分かるよう色を変え、閉じている間はその数を文言の右に添える。
 */
export default function SeriesPanelTagFilterToggle({
  isOpen,
  onOpenChange,
  selectedCount,
  isCompact = false,
}: SeriesPanelTagFilterToggleProps) {
  const isActive = selectedCount > 0;
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onOpenChange(!isOpen);
    startRipple(event);
  }

  return (
    <button
      type="button"
      data-tag-filter-toggle={isCompact ? "compact" : "text"}
      aria-expanded={isOpen}
      onClick={press}
      className={`group relative flex flex-none cursor-pointer items-center overflow-hidden rounded-full whitespace-nowrap transition-colors duration-150 hover:bg-point/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point ${isCompact ? "h-7.5 gap-1.25 border px-2.75 text-[0.75rem] hover:border-point" : "gap-1.5 px-3 py-1 text-[0.8125rem] font-medium"} ${isActive ? "border-point text-point" : "border-rule"} ${isCompact && isActive ? "bg-point/6" : ""}`}
    >
      <FilterIcon className="size-3.5" />
      {/* 読み上げの名前は、縮めた文言でも何の操作か分かるよう「タグで絞り込む」のままにする。 */}
      <span>
        タグ<span className={isCompact ? "sr-only" : ""}>で絞り込む</span>
      </span>
      {!isOpen && selectedCount > 0 && (
        <>
          {" "}
          <span className="min-w-5 rounded-full bg-point px-1.5 text-center text-[0.75rem] font-bold text-paper tabular-nums">
            {selectedCount}
          </span>
        </>
      )}
      {!isCompact && (
        <ChevronDownIcon className="size-4 text-ink-muted transition-transform duration-200 ease-tap group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      )}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
