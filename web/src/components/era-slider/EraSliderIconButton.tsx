"use client";

/**
 * era スライダーの見出しに並べる、アイコンだけのボタン 1 つを描く部品を置く。
 * 押したときの動作は持たず、呼び出し側が `onClick` で決める。
 */

import type { ReactNode } from "react";
import Button from "@/components/shared/Button";

type EraSliderIconButtonProps = {
  /** 画面に文字を出さないので、読み上げの名前になる文。 */
  label: string;
  icon: ReactNode;
  /** 渡すと、押した状態を伝えるトグルのボタンになり、押した状態では色が変わる。 */
  isPressed?: boolean;
  onClick: () => void;
};

/** `icon` だけを出し、押した状態では地とアイコンを青にするボタンを描く。 */
export default function EraSliderIconButton({
  label,
  icon,
  isPressed,
  onClick,
}: EraSliderIconButtonProps) {
  return (
    <Button
      size="icon"
      aria-label={label}
      aria-pressed={isPressed}
      isActive={isPressed}
      onClick={onClick}
    >
      {icon}
    </Button>
  );
}
