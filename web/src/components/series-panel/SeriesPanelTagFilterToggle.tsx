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
   * `small` は、文言を「タグ」に縮めて山形を省き、開いている間も絞り込み中と同じ色にする。
   * 省くと `medium` になる。
   */
  size?: "small" | "medium";
};

/**
 * 「タグで絞り込む」のボタンを描き、押すと開閉を反転して `onOpenChange` を呼び、押した位置から波を出す。
 * 選んだタグがあれば、絞り込み中だと分かるよう色を変え、閉じている間はその数を文言の右に添える。
 */
export default function SeriesPanelTagFilterToggle({
  isOpen,
  onOpenChange,
  selectedCount,
  size = "medium",
}: SeriesPanelTagFilterToggleProps) {
  const isSmall = size === "small";
  const isActive = selectedCount > 0 || (isSmall && isOpen);
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onOpenChange(!isOpen);
    startRipple(event);
  }

  return (
    <button
      type="button"
      data-tag-filter-toggle
      aria-expanded={isOpen}
      onClick={press}
      className={`group relative flex flex-none cursor-pointer items-center overflow-hidden rounded-full border whitespace-nowrap transition-colors duration-150 hover:border-point hover:bg-point/6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point ${isSmall ? "h-7.5 gap-1.25 px-2.75 text-[0.75rem]" : "gap-1.5 px-3 py-1 text-[0.8125rem] font-medium"} ${isActive ? "border-point bg-point/6 text-point" : "border-rule bg-paper"}`}
    >
      <FilterIcon className={`size-3.5 ${isSmall ? "" : "text-point"}`} />
      {/* 読み上げの名前は、縮めた文言でも何の操作か分かるよう「タグで絞り込む」のままにする。 */}
      <span>
        タグ<span className={isSmall ? "sr-only" : ""}>で絞り込む</span>
      </span>
      {!isOpen && selectedCount > 0 && (
        <>
          {" "}
          <span className="min-w-5 rounded-full bg-point px-1.5 text-center text-[0.75rem] font-bold text-paper tabular-nums">
            {selectedCount}
          </span>
        </>
      )}
      {!isSmall && (
        <ChevronDownIcon className="size-4 text-ink-muted transition-transform duration-200 ease-tap group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      )}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
