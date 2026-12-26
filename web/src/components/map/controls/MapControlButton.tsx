"use client";

/**
 * 地図を動かす、アイコンだけのボタン 1 つを描く部品を置く。
 * 押したときの地図の動きは持たず、使う側が `onPress` で決める。
 */

import type { MouseEvent, ReactNode } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import Button from "@/components/shared/Button";

type MapControlButtonProps = {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  icon: ReactNode;
  isDisabled?: boolean;
  onPress: (event: MouseEvent<HTMLButtonElement>) => void;
};

/** 押した位置から波を出し、`onPress` を呼ぶボタンを描く。 */
export default function MapControlButton({
  label,
  icon,
  isDisabled = false,
  onPress,
}: MapControlButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    startRipple(event);
    onPress(event);
  }

  return (
    <Button
      variant="floating"
      size="icon"
      aria-label={label}
      disabled={isDisabled}
      onClick={press}
      className="pointer-events-auto relative overflow-hidden"
    >
      {icon}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </Button>
  );
}
