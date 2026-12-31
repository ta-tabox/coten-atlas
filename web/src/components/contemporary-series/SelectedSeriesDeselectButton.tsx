"use client";

/**
 * 選択中のシリーズのカードの中身いっぱいに広がる、押すと選択を外すボタンを描く部品を置く。
 * カードの枠と地の色は持たず、`SelectedSeriesCard` が持つ。
 */

import type { ReactNode } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRippleButton from "@/components/press-ripple/PressRippleButton";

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
  return (
    <PressRippleButton
      onPress={onDeselect}
      className="group flex w-full cursor-pointer items-center gap-2 rounded-[inherit] pt-1.5 pr-1 pb-0.5 pl-3.5 text-left transition-colors duration-200 hover:bg-selected/7 motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
    >
      {children}
      <span className="sr-only">の選択を解除</span>
      {/* カードの地が赤いので、× の地はグレーでなく同じ赤を濃くした色にする。
          カードの全体がボタンで、中にボタンを入れられないので、`Button` を使わず、大きさだけを `Button` の `icon` に揃える。 */}
      <span
        data-deselect-mark
        className="flex size-9 flex-none items-center justify-center rounded-full transition-colors duration-200 group-hover:bg-selected/10 group-active:bg-selected/18 group-active:duration-0 motion-reduce:transition-none"
      >
        <CloseIcon className="size-4.5" />
      </span>
    </PressRippleButton>
  );
}
