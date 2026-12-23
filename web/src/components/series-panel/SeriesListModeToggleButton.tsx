"use client";

/**
 * 一覧の切り替えのトグルのボタン 1 つを、名前と件数で描く部品を置く。
 * 2 つのボタンを並べる枠は `SeriesListModeToggle` が持つ。
 */

import type { MouseEvent } from "react";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SeriesListModeToggleButtonProps = {
  label: string;
  /** 名前の右に添える、ボタンを選ぶと一覧に並ぶシリーズの数。 */
  count: number;
  isSelected: boolean;
  /** 選んでいないボタンを押したときだけ呼ぶ。 */
  onPress: () => void;
};

/**
 * 名前と件数を並べたボタンを描き、選んでいる間は白地にして件数を太字の色で示す。
 * 選んでいないボタンを押すと、`onPress` を呼び、押した位置から波を出す。
 */
export default function SeriesListModeToggleButton({
  label,
  count,
  isSelected,
  onPress,
}: SeriesListModeToggleButtonProps) {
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
      {/* 件数の桁数が変わってもボタンの幅が変わらないよう、3 桁が収まる幅を常に空けておく。 */}
      <span
        className={`min-w-6.5 text-center text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-point" : ""}`}
      >
        {count}
      </span>
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
