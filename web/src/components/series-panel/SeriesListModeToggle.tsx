"use client";

/**
 * 一覧に地図のシリーズを並べるか横断テーマのシリーズを並べるかを切り替える、中身の幅だけを取る小さなトグルを描く部品を置く。
 * 同じ切り替えを親の幅いっぱいに並べるタブは `SeriesListModeTabs` が持つ。
 * どちらを選んでいるかは保持せず、`isCrossThemeOpen` で受け取り、選び直した側を `onCrossThemeOpenChange` で返す。
 */

import type { ComponentProps } from "react";
import type SeriesListModeTabs from "@/components/series-panel/SeriesListModeTabs";
import ToggleButton from "@/components/shared/ToggleButton";

/** 「地図」と「横断テーマ」のボタンを、灰色の地の枠の中に、中身の幅で並べる。 */
export default function SeriesListModeToggle({
  isCrossThemeOpen,
  seriesOnMapCount,
  crossThemeCount,
  onCrossThemeOpenChange,
}: ComponentProps<typeof SeriesListModeTabs>) {
  return (
    <div
      data-mode-switch
      className="flex w-fit rounded-control bg-ink/9 p-px font-body"
    >
      <ToggleButton
        label="地図"
        count={seriesOnMapCount}
        isSelected={!isCrossThemeOpen}
        onPress={() => onCrossThemeOpenChange(false)}
      />
      <ToggleButton
        label="横断テーマ"
        count={crossThemeCount}
        isSelected={isCrossThemeOpen}
        onPress={() => onCrossThemeOpenChange(true)}
      />
    </div>
  );
}
