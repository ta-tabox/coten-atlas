"use client";

/**
 * 一覧に地図のシリーズを並べるか横断テーマのシリーズを並べるかを切り替える、2 つのタブを描く部品を置く。
 * どちらのタブを選んでいるかは保持せず、`isCrossThemeOpen` で受け取り、選び直した側を `onCrossThemeOpenChange` で返す。
 */

import Toggle from "@/components/toggle/Toggle";

type SeriesListModeTabsProps = {
  /** 横断テーマのタブを選んでいるか。 */
  isCrossThemeOpen: boolean;
  seriesOnMapCount: number;
  crossThemeCount: number;
  /** 選んでいない側のタブを押したときだけ、押したタブが横断テーマかを渡して呼ぶ。 */
  onCrossThemeOpenChange: (isOpen: boolean) => void;
};

/** 「地図のシリーズ」と「横断テーマ」のタブを、薄い地の枠の中に同じ幅で並べる。 */
export default function SeriesListModeTabs({
  isCrossThemeOpen,
  seriesOnMapCount,
  crossThemeCount,
  onCrossThemeOpenChange,
}: SeriesListModeTabsProps) {
  return (
    <div data-mode-switch>
      <Toggle
        variant="wide"
        options={[
          { label: "地図のシリーズ", count: seriesOnMapCount },
          { label: "横断テーマ", count: crossThemeCount },
        ]}
        isSecondSelected={isCrossThemeOpen}
        onChange={onCrossThemeOpenChange}
      />
    </div>
  );
}
