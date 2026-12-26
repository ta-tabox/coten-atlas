"use client";

/**
 * 地図を動かす、アイコンだけのボタン 1 つを描く部品を置く。
 * 押したときの地図の動きは持たず、使う側が `onPress` で決める。
 */

import type { ComponentProps, MouseEvent, ReactNode } from "react";
import PressRippleButton from "@/components/press-ripple/PressRippleButton";
import Button from "@/components/shared/Button";

type MapControlButtonProps = Pick<
  ComponentProps<typeof Button>,
  "size" | "isGrouped"
> & {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  icon: ReactNode;
  isDisabled?: boolean;
  /** 地図を動かすときに `event` を `originalEvent` に渡すと、ドラッグと同じ利用者の操作として、候補の一覧とツールチップが閉じる。 */
  onPress: (event: MouseEvent<HTMLButtonElement>) => void;
};

/** 押した位置から波を出し、`onPress` を呼ぶボタンを描く。 */
export default function MapControlButton({
  size,
  isGrouped,
  label,
  icon,
  isDisabled = false,
  onPress,
}: MapControlButtonProps) {
  function press(event: MouseEvent<HTMLButtonElement>): boolean {
    onPress(event);

    return true;
  }

  return (
    <PressRippleButton
      as={Button}
      variant="floating"
      size={size}
      isGrouped={isGrouped}
      aria-label={label}
      disabled={isDisabled}
      onPress={press}
    >
      {icon}
    </PressRippleButton>
  );
}
