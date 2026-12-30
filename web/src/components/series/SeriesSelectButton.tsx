"use client";

/**
 * 押すとシリーズを選ぶ枠付きのボタンを、右端の山形と押した位置から出る波を付けて描く部品を置く。
 * 中に並べる題名や年代は持たず、使う側が `children` で渡す。
 */

import type { ReactNode } from "react";
import PressRippleButton from "@/components/press-ripple/PressRippleButton";
import RowChevron from "@/components/series/RowChevron";

type SeriesSelectButtonProps = {
  seriesId: string;
  onSelect: (seriesId: string) => void;
  /**
   * 余白と中の並べ方と、地の色・ホバーの見た目を決める Tailwind のクラス。
   * 中身が山形と重ならない余白にする。
   */
  className: string;
  /** 山形を置く位置を決める Tailwind のクラス。 */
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
  function press(): boolean {
    onSelect(seriesId);

    return true;
  }

  return (
    <PressRippleButton
      onPress={press}
      className={`group w-full cursor-pointer overflow-hidden rounded-lg border border-rule text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${className}`}
    >
      {children}
      <RowChevron position={chevronPosition} />
    </PressRippleButton>
  );
}
