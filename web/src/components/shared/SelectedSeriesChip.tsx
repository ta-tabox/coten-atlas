"use client";

/**
 * 選択中のシリーズの題名と、その選択を外す × のボタンを、角丸の枠に並べて描く部品を置く。
 * 押した後の処理は持たず、`onDeselect` を受ける側が決める。
 *
 * era スライダーが固定している年の範囲が、どのシリーズの期間かを題名で示す。
 */

import type { MouseEvent } from "react";
import CloseIcon from "@/components/icons/CloseIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";

type SelectedSeriesChipProps = {
  title: string;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/**
 * 選択の色の点と題名と × のボタンを並べた枠を描き、× を押すと `onDeselect` を呼ぶ。
 * `onDeselect` が押下を受けたときだけ、× のボタンの中に波を出す。
 * 題名が枠に収まらなければ末尾を省略し、全文は `title` 属性に残す。
 */
export default function SelectedSeriesChip({
  title,
  onDeselect,
}: SelectedSeriesChipProps) {
  const { ripple, startRipple, clearRipple } = usePressRipple();

  function press(event: MouseEvent<HTMLButtonElement>): void {
    if (onDeselect()) {
      startRipple(event);
    }
  }

  return (
    <span
      data-selected-series-chip
      className="inline-flex h-6.5 max-w-full min-w-0 items-center gap-1.5 rounded-full border border-selected/40 bg-paper pr-0.5 pl-2.5 text-[0.75rem] text-ink"
    >
      <span
        aria-hidden="true"
        className="size-2 flex-none rounded-full bg-selected"
      />
      <span title={title} className="min-w-0 truncate font-medium">
        {title}
      </span>
      <button
        type="button"
        aria-label={`${title}の選択を外す`}
        onClick={press}
        className="relative grid size-5.5 flex-none cursor-pointer place-items-center overflow-hidden rounded-full text-ink-muted hover:bg-rule/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-point"
      >
        <CloseIcon className="size-3" />
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
    </span>
  );
}
