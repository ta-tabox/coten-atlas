"use client";

/**
 * タグの絞り込みを解除するボタンを描く部品を置く。
 * いつ出すかと、押下を解除へ反映するまでの待ちは持たず、使う側が決める。
 */

import CloseIcon from "@/components/icons/CloseIcon";
import Button from "@/components/shared/Button";

type TagFilterClearButtonProps = {
  /** false の間は、透明にして押せなくする。 */
  isShown: boolean;
  onClear: () => void;
  /**
   * true なら、地図に重ねても文字が読めるよう、半透明の白い地を付ける。
   * 省けば、押すかマウスを載せるまで、文字とアイコンだけを出す。
   */
  hasBackdrop?: boolean;
};

/** 「絞り込みを解除」のボタンを、透明度を動かしながら出し入れして描く。 */
export default function TagFilterClearButton({
  isShown,
  onClear,
  hasBackdrop = false,
}: TagFilterClearButtonProps) {
  return (
    <div
      data-tag-filter-clear={hasBackdrop ? "backdrop" : "plain"}
      data-open={isShown}
      className={`flex flex-none rounded-full transition-[opacity,visibility,background-color] duration-200 data-[open=false]:invisible data-[open=false]:opacity-0 motion-reduce:transition-none ${hasBackdrop ? "bg-paper/80 hover:bg-paper" : ""}`}
    >
      <Button variant="tertiary" size="small" onClick={onClear}>
        <CloseIcon className="size-3.5" />
        絞り込みを解除
      </Button>
    </div>
  );
}
