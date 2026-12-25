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
   * 名前の右に添える件数。
   * null なら添えない。
   */
  count: number | null;
  isSelected: boolean;
  /**
   * `small` は、文字と高さを一段小さくし、選んでいる間は名前も太字にする。
   * 省くと `medium` になる。
   */
  size?: "small" | "medium";
  /**
   * 選んでいる間に白い背景を持つか。
   * 省くと持ち、使う側がボタンの奥に背景を描くときは false を渡す。
   */
  hasBackground?: boolean;
  /** 選んでいないボタンを押したときだけ呼ぶ。 */
  onPress: () => void;
};

/**
 * 名前と件数を並べたボタンを描き、選んでいる間は、文字と件数の色を変え、`hasBackground` なら白い背景も付ける。
 * 選んでいないボタンを押すと、`onPress` を呼び、押した位置から波を出す。
 */
export default function ToggleButton({
  label,
  count,
  isSelected,
  size = "medium",
  hasBackground = true,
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
      className={`relative flex cursor-pointer items-center gap-1 overflow-hidden rounded-full px-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${size === "small" ? "h-6 text-[0.75rem] aria-pressed:font-bold" : "h-6.5 text-[0.8125rem] font-medium"} ${isSelected ? "text-heading" : "text-ink-muted hover:text-ink"} ${isSelected && hasBackground ? "bg-paper shadow-sm" : ""}`}
    >
      {label}
      {count !== null && (
        // 件数の桁数が変わってもボタンの幅が変わらないよう、3 桁が収まる幅を常に空けておく。
        <span
          className={`min-w-6.5 text-center text-[0.75rem] tabular-nums ${isSelected ? "font-bold text-point" : ""}`}
        >
          {count}
        </span>
      )}
      <PressRipple origin={ripple} onEnd={clearRipple} />
    </button>
  );
}
