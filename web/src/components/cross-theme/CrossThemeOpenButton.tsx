"use client";

/**
 * 横断テーマのモードに入るボタンを描く部品を置く。
 * 押した後の処理は持たず、受け取った `onOpen` を呼ぶ。
 */

import RowChevron from "@/components/shared/RowChevron";

type CrossThemeOpenButtonProps = {
  /** ボタンの中に添える、横断テーマのシリーズの数。 */
  seriesCount: number;
  onOpen: () => void;
};

/** 「横断テーマ」の文字と件数と右向きの山形を、白地の小さな角丸のボタンで描く。 */
export default function CrossThemeOpenButton({
  seriesCount,
  onOpen,
}: CrossThemeOpenButtonProps) {
  return (
    <button
      type="button"
      data-cross-theme-open
      onClick={onOpen}
      className="group relative flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-paper pr-8 pl-3 font-body text-[0.8125rem] text-ink shadow-sm hover:bg-rule/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
    >
      横断テーマ
      <span className="text-[0.75rem] text-ink-muted tabular-nums">
        {seriesCount}件
      </span>
      <RowChevron />
    </button>
  );
}
