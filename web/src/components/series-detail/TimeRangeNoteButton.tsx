/**
 * 年代に諸説があることを常に示し、押すと注釈の文を開閉するボタンを描く部品を置く。
 * 注釈の文と、開いているかの状態は持たず、使う側が持つ。
 */

import type { MouseEvent } from "react";
import ChevronDownIcon from "@/components/icons/ChevronDownIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import Button from "@/components/shared/Button";

type TimeRangeNoteButtonProps = {
  isOpen: boolean;
  /** 開閉する注釈の文の要素の id。 */
  noteId: string;
  onOpenChange: (isOpen: boolean) => void;
};

/** 「諸説あり」のボタンを描き、押すと波を出して、切り替えた後の開閉を `onOpenChange` に渡す。 */
export default function TimeRangeNoteButton({
  isOpen,
  noteId,
  onOpenChange,
}: TimeRangeNoteButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    startRipple(event);
    onOpenChange(!isOpen);
  }

  return (
    <Button
      size="small"
      isActive={isOpen}
      aria-expanded={isOpen}
      aria-controls={noteId}
      onClick={press}
      className="group relative overflow-hidden"
    >
      諸説あり
      <ChevronDownIcon className="size-4 transition-transform duration-200 ease-tap group-aria-expanded:rotate-180 motion-reduce:transition-none" />
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </Button>
  );
}
