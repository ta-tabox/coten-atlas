"use client";

/**
 * 一覧に地図のシリーズを並べるか横断テーマのシリーズを並べるかの切り替えを描く部品を置く。
 * どちらを選んでいるかは保持せず、`isCrossThemeOpen` で受け取り、選び直した側を `onCrossThemeOpenChange` で返す。
 */

import Toggle from "@/components/toggle/Toggle";

type SeriesListModeSwitchProps = {
  /** 横断テーマの側を選んでいるか。 */
  isCrossThemeOpen: boolean;
  seriesOnMapCount: number;
  crossThemeCount: number;
  /** 選んでいない側を押したときだけ、押した側が横断テーマかを渡して呼ぶ。 */
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  /**
   * true なら、名前を短くし、中身の幅だけを取る。
   * 省けば、親の幅いっぱいを 2 等分する。
   */
  isCompact?: boolean;
};

/** 「地図のシリーズ」（`isCompact` なら「地図」）と「横断テーマ」を、それぞれの件数を添えて並べる。 */
export default function SeriesListModeSwitch({
  isCrossThemeOpen,
  seriesOnMapCount,
  crossThemeCount,
  onCrossThemeOpenChange,
  isCompact = false,
}: SeriesListModeSwitchProps) {
  return (
    <div data-mode-switch className={isCompact ? "w-fit" : ""}>
      <Toggle
        variant={isCompact ? "medium" : "wide"}
        options={[
          {
            label: isCompact ? "地図" : "地図のシリーズ",
            count: seriesOnMapCount,
          },
          { label: "横断テーマ", count: crossThemeCount },
        ]}
        isSecondSelected={isCrossThemeOpen}
        onChange={onCrossThemeOpenChange}
      />
    </div>
  );
}
