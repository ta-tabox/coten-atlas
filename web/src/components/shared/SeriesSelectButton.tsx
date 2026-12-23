"use client";

/**
 * 押すとシリーズを選ぶ枠付きのボタンを、右端の山形と押した位置から出る波を付けて描く部品を置く。
 * 中に並べる題名や年代は持たず、使う側が `children` で渡す。
 */

import type { MouseEvent, ReactNode } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import RowChevron from "@/components/shared/RowChevron";

type SeriesSelectButtonProps = {
  seriesId: string;
  onSelect: (seriesId: string) => void;
  /**
   * 余白と中の並べ方のユーティリティ。
   * 中身が山形と重ならない余白にする。
   */
  className: string;
  /** 山形を置く位置のユーティリティ。 */
  chevronPosition: string;
  /** ボタンの中に置くので、`span` などの文中の要素だけで組む。 */
  children: ReactNode;
};

/** `children` を入れたボタンを描き、押すと `seriesId` を渡して `onSelect` を呼ぶ。 */
export default function SeriesSelectButton({
  seriesId,
  onSelect,
  className,
  chevronPosition,
  children,
}: SeriesSelectButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onSelect(seriesId);
    startRipple(event);
  }

  return (
    <button
      type="button"
      onClick={press}
      className={`group relative w-full cursor-pointer overflow-hidden rounded-lg border border-ink/10 bg-paper text-left transition-colors duration-150 hover:border-point hover:bg-point/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${className}`}
    >
      {children}
      <RowChevron position={chevronPosition} isPressed={ripple !== null} />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
