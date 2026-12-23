"use client";

/**
 * 一つを選んで切り替えるトグルの、ボタン 1 つを描く部品を置く。
 * ボタンを並べる灰色の枠と、どれを選んでいるかは使う側が持つ。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type ToggleButtonProps = {
  label: string;
  /**
   * 名前の右に添える、ボタンを選ぶと一覧に並ぶシリーズの数。
   * null なら添えない。
   */
  count: number | null;
  isSelected: boolean;
  /** 選んでいないボタンを押したときだけ呼ぶ。 */
  onPress: () => void;
};

/**
 * 名前と件数を並べたボタンを描き、選んでいる間は白地にして、件数があれば太字の色で示す。
 * 選んでいないボタンを押すと、`onPress` を呼び、押した位置から波を出す。
 */
export default function ToggleButton({
  label,
  count,
  isSelected,
  onPress,
}: ToggleButtonProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (isSelected) {
      return;
    }

    onPress();
    startRipple(event);
  }

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={press}
      className={`relative flex h-6.5 cursor-pointer items-center gap-1 overflow-hidden rounded-full px-2.5 text-[0.8125rem] font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isSelected ? "bg-paper text-heading shadow-sm" : "text-ink-muted hover:text-ink"}`}
    >
      {label}
      {count !== null && (
        <span
          className={`text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-point" : ""}`}
        >
          {count}
        </span>
      )}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
