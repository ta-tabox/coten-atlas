"use client";

/**
 * 一覧に地図のシリーズを並べるか横断テーマのシリーズを並べるかを切り替える、2 つのタブを描く部品を置く。
 * どちらのタブを選んでいるかは保持せず、`isCrossThemeOpen` で受け取り、選び直した側を `onCrossThemeOpenChange` で返す。
 */

import SeriesListModeBackground from "@/components/series-panel/SeriesListModeBackground";
import SeriesListModeTab from "@/components/series-panel/SeriesListModeTab";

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
    <div
      data-mode-switch
      className="relative isolate grid grid-cols-2 gap-0.5 rounded-control border border-rule bg-fill p-0.75 font-body"
    >
      <SeriesListModeBackground
        isCrossThemeOpen={isCrossThemeOpen}
        className="rounded-control-inner"
      />
      <SeriesListModeTab
        label="地図のシリーズ"
        count={seriesOnMapCount}
        isSelected={!isCrossThemeOpen}
        onPress={() => onCrossThemeOpenChange(false)}
      />
      <SeriesListModeTab
        label="横断テーマ"
        count={crossThemeCount}
        isSelected={isCrossThemeOpen}
        onPress={() => onCrossThemeOpenChange(true)}
      />
    </div>
  );
}
