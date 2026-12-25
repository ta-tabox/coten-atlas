"use client";

/**
 * 選択中のシリーズのカードの中身いっぱいに広がる、押すと選択を外すボタンを描く部品を置く。
 * カードの枠と地の色は持たず、`SelectedSeriesCard` が持つ。
 */

import type { MouseEvent, ReactNode } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SelectedSeriesDeselectButtonProps = {
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
  /** × の左に置く、シリーズの題名。 */
  children: ReactNode;
};

/**
 * `children` と × を並べ、押すと `onDeselect` を呼び、受けたときだけ押した位置から波を出す。
 * カードのどこにマウスを載せても、カードの地を濃くし、`Button` の三つ目の種類と同じように × の丸い地を出す。
 */
export default function SelectedSeriesDeselectButton({
  onDeselect,
  children,
}: SelectedSeriesDeselectButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (onDeselect()) {
      startRipple(event);
    }
  }

  return (
    <button
      type="button"
      onClick={press}
      className="group relative flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-[inherit] pt-2 pr-1.5 pb-1 pl-3.5 text-left transition-colors duration-200 hover:bg-selected/7 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      {children}
      <span className="sr-only">の選択を解除</span>
      {/* カードの地が赤いので、× の地はグレーでなく同じ赤を濃くした色にする。 */}
      <span
        data-deselect-mark
        className="flex size-7.5 flex-none items-center justify-center rounded-full transition-colors duration-200 group-hover:bg-selected/10 group-active:bg-selected/18 group-active:duration-0 motion-reduce:transition-none"
      >
        <CloseIcon className="size-4" />
      </span>
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
