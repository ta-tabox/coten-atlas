"use client";

/**
 * era スライダーの見出しに並べる、シリーズの選択を外す文字のボタン 1 つを描く部品を置く。
 * 選択を外した後の処理は持たず、呼び出し側が `onDeselect` で決める。
 *
 * 選択を外すとスライダーの固定が解けてこのボタンも消えるので、押した位置からの波が見える間だけ `onDeselect` を待たせる。
 */

import type { MouseEvent } from "react";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type EraSliderDeselectButtonProps = {
  onDeselect: () => void;
};

/** 「選択を外す」の文字を角丸の枠に入れたボタンを描き、押すと波を出してから `onDeselect` を呼ぶ。 */
export default function EraSliderDeselectButton({
  onDeselect,
}: EraSliderDeselectButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();
  const { press: deselectAfterPress } = useDelayedPress(onDeselect);

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (deselectAfterPress(undefined)) {
      startRipple(event);
    }
  }

  return (
    <button
      type="button"
      onClick={press}
      className="relative h-6.5 cursor-pointer overflow-hidden rounded-full border border-rule bg-paper px-2.5 text-[0.75rem] whitespace-nowrap text-ink transition-colors duration-150 hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
    >
      選択を外す
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
