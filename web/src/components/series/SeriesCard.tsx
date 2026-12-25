"use client";

/**
 * シリーズ 1 件を、名前とその下の 1 行を持つ枠付きのボタン（カード）で描く部品を置く。
 * 下の行に何を出すかと、押した後の処理は持たず、呼び出し側が渡す。
 */

import type { MouseEvent, ReactNode } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import RowChevron from "@/components/series/RowChevron";
import Tooltip from "@/components/shared/Tooltip";

type SeriesCardProps = {
  title: string;
  /** 名前の下の行に出す中身で、null なら行を出さない。 */
  detail: ReactNode;
  /** 省くと、選択中でないカードになる。 */
  isSelected?: boolean;
  onPress: () => void;
};

/**
 * 名前（`title`）を 1 行に描き、押すと `onPress` を呼んで、押した位置から波を出す。
 * 名前がカードの幅に収まらなければ末尾を省略し、全文はツールチップ（`Tooltip`）で示す。
 * 選択中なら、文字の色に加えて、枠の色・地の色・名前の左の赤い点・太字で示す。
 * 選択中でないカードは、右端に山形を出す。
 */
export default function SeriesCard({
  title,
  detail,
  isSelected = false,
  onPress,
}: SeriesCardProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    onPress();
    startRipple(event);
  }

  return (
    <Tooltip text={title}>
      <button
        type="button"
        onClick={press}
        aria-current={isSelected ? "true" : undefined}
        className={`group relative w-full cursor-pointer overflow-hidden rounded-control border py-2.5 pr-9 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isSelected ? "border-selected bg-selected-fill pl-6 font-bold text-selected" : "border-rule bg-paper pl-3.5 hover:border-point"}`}
      >
        {/* 選択中のカードに付ける赤い点は、名前と下の行の頭を点の右へずらして置く。 */}
        {isSelected && (
          <span
            aria-hidden="true"
            data-selected-dot
            className="absolute top-[1.175rem] left-3 size-2 rounded-full bg-selected"
          />
        )}
        <span data-series-title className="block truncate text-[0.9rem]">
          {title}
        </span>
        {detail !== null && (
          <span className="block text-[0.75rem] font-normal text-ink-muted tabular-nums">
            {detail}
          </span>
        )}
        {!isSelected && <RowChevron isPressed={ripple !== null} />}
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
    </Tooltip>
  );
}
