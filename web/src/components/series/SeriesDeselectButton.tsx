"use client";

/**
 * シリーズの選択を外す、× の丸いボタンを描く部品を置く。
 * 押した後の処理は持たず、`onDeselect` を受ける側が決める。
 */

import type { MouseEvent } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import Button from "@/components/shared/Button";

type SeriesDeselectButtonProps = {
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/**
 * 「選択を解除」と読み上げる × のボタンを描き、押すと `onDeselect` を呼ぶ。
 * `onDeselect` が押下を受けたときだけ、押した位置から波を出す。
 */
export default function SeriesDeselectButton({
  onDeselect,
}: SeriesDeselectButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (onDeselect()) {
      startRipple(event);
    }
  }

  return (
    <Button
      size="icon"
      aria-label="選択を解除"
      onClick={press}
      className="relative overflow-hidden"
    >
      <CloseIcon className="size-4" />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </Button>
  );
}
