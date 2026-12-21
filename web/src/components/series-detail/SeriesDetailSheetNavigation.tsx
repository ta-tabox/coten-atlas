"use client";

/**
 * スマホの幅のシートに置いた詳細の上端に、一覧へ戻るボタンの行を描く部品を置く。
 * デスクトップの幅の詳細カードには置かず、カードは見出しの閉じるボタンだけを持つ。
 * ボタンは押した後の処理は持たず、受け取った関数を呼ぶ。
 */

import type { MouseEvent } from "react";
import ChevronLeftIcon from "@/components/icons/ChevronLeftIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SeriesDetailSheetNavigationProps = {
  /**
   * 一覧へ戻るボタンの押下で呼ぶ。
   * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
   */
  onBackToList: () => boolean;
};

/**
 * 左に「← 一覧へ」を置く。
 * 「← 一覧へ」は `onBackToList` が押下を受けたときだけ、押した位置から波を出す。
 */
export default function SeriesDetailSheetNavigation({
  onBackToList,
}: SeriesDetailSheetNavigationProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function pressBack(event: MouseEvent<HTMLButtonElement>): void {
    if (onBackToList()) {
      startRipple(event);
    }
  }

  return (
    <nav aria-label="詳細の操作" className="-mx-1.5 mb-2 flex items-center">
      <button
        type="button"
        onClick={pressBack}
        className="relative flex h-8 cursor-pointer items-center gap-0.5 overflow-hidden rounded-control pr-2.5 pl-1 text-[0.875rem] font-medium text-point hover:bg-point/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
      >
        <ChevronLeftIcon className="size-4.5" />
        一覧へ
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
    </nav>
  );
}
