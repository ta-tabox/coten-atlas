"use client";

/**
 * シリーズの選択を外して詳細を閉じる、× のボタンを描く部品を置く。
 * 押した後の処理は持たず、`onDeselect` を受ける側が決める。
 */

import type { MouseEvent } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SeriesDetailDeselectButtonProps = {
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/**
 * 「選択を解除」と読み上げる × のボタンを描き、押すと `onDeselect` を呼ぶ。
 * `onDeselect` が押下を受けたときだけ、押した位置から波を出す。
 */
export default function SeriesDetailDeselectButton({
  onDeselect,
}: SeriesDetailDeselectButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (onDeselect()) {
      startRipple(event);
    }
  }

  return (
    <button
      type="button"
      aria-label="選択を解除"
      onClick={press}
      className="relative -mr-1.5 grid size-8 flex-none cursor-pointer place-items-center overflow-hidden rounded-full text-ink-muted transition-colors duration-150 hover:bg-rule/50 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
    >
      <CloseIcon className="size-4.5" />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
