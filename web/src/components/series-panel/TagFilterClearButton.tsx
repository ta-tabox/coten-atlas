"use client";

/**
 * タグの絞り込みを解除するボタンを描く部品を置く。
 * いつ出すかと、押下を解除へ反映するまでの待ちは持たず、使う側が決める。
 */

import type { MouseEvent } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import Button from "@/components/shared/Button";

type TagFilterClearButtonProps = {
  /** false の間は、透明にして押せなくする。 */
  isShown: boolean;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onClear: () => boolean;
  /**
   * true なら、地図に重ねても文字が読めるよう、半透明の白い地を付ける。
   * 省けば、押すかマウスを載せるまで、文字とアイコンだけを出す。
   */
  hasBackdrop?: boolean;
};

/**
 * 「絞り込みを解除」のボタンを、透明度を動かしながら出し入れして描く。
 * `onClear` が押下を受けたときだけ、押した位置から波を出す。
 */
export default function TagFilterClearButton({
  isShown,
  onClear,
  hasBackdrop = false,
}: TagFilterClearButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (onClear()) {
      startRipple(event);
    }
  }

  return (
    <div
      data-tag-filter-clear={hasBackdrop ? "backdrop" : "plain"}
      data-open={isShown}
      className={`flex flex-none rounded-full transition-[opacity,visibility,background-color] duration-200 data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none ${hasBackdrop ? "bg-paper/80 hover:bg-paper" : ""}`}
    >
      <Button
        variant="tertiary"
        size="small"
        onClick={press}
        className="relative overflow-hidden"
      >
        <CloseIcon className="size-3.5" />
        絞り込みを解除
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </Button>
    </div>
  );
}
