"use client";

/**
 * era スライダーの見出しに並べる、シリーズの選択を解除する文字のボタン 1 つを描く部品を置く。
 * 押した後の処理は持たず、`onDeselect` を受ける側が決める。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type EraSliderDeselectButtonProps = {
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/**
 * 「選択を解除」の文字を角丸の枠に入れたボタンを描き、押すと `onDeselect` を呼ぶ。
 * `onDeselect` が押下を受けたときだけ、押した位置から波を出す。
 */
export default function EraSliderDeselectButton({
  onDeselect,
}: EraSliderDeselectButtonProps) {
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
      className="relative h-6.5 flex-none cursor-pointer overflow-hidden rounded-full border border-rule bg-paper px-3 text-[0.75rem] font-medium whitespace-nowrap text-point transition-colors duration-150 hover:border-point focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
    >
      選択を解除
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
