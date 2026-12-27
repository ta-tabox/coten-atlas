"use client";

/**
 * スマホの幅の一覧のシートの段と、その段で era スライダーを出すかを持つフックを置く。
 */

import { useState } from "react";
import { SHEET_STAGE, type SheetStage } from "@/lib/sheet/sheet";

/** `useListSheet` が返す、一覧のシートの状態と、それを変える関数。 */
export type ListSheet = {
  stage: SheetStage;
  changeStage: (stage: SheetStage) => void;
  /** 横断テーマの一覧の段を `expanded` にし、横断テーマのモードに入るときに呼ぶ。 */
  expandCrossTheme: () => void;
  /** いまの段で era スライダーを出すかで、シートは `half` と `expanded` の段だけをこの値で出し分ける。 */
  isEraSliderShown: boolean;
  /** いまの段で era スライダーを出すかを変える。 */
  changeEraSliderShown: (isShown: boolean) => void;
};

/**
 * 一覧のシートの段を、地図のシリーズを並べる間と、横断テーマのモード（`isCrossThemeOpen`）の間とで別に持ち、いま並べている側の段を返す。
 * 横断テーマのモードから出ると、モードに入る前の段に戻る。
 *
 * `expanded` の段は一覧を広く見せる段なので、era スライダーを出すかを `half` の段と別に持ち、`expanded` の段へ広げるたびに隠した状態から始める。
 */
export function useListSheet(isCrossThemeOpen: boolean): ListSheet {
  const [mapStage, setMapStage] = useState<SheetStage>(SHEET_STAGE.peek);
  const [crossThemeStage, setCrossThemeStage] = useState<SheetStage>(
    SHEET_STAGE.expanded,
  );
  const [isShownInHalf, setIsShownInHalf] = useState(true);
  const [isShownInExpanded, setIsShownInExpanded] = useState(false);
  const isExpanded = mapStage === SHEET_STAGE.expanded;

  function changeStage(next: SheetStage): void {
    if (isCrossThemeOpen) {
      setCrossThemeStage(next);

      return;
    }

    setMapStage(next);

    if (next !== SHEET_STAGE.expanded) {
      setIsShownInExpanded(false);
    }
  }

  return {
    stage: isCrossThemeOpen ? crossThemeStage : mapStage,
    changeStage,
    expandCrossTheme: () => setCrossThemeStage(SHEET_STAGE.expanded),
    isEraSliderShown: isExpanded ? isShownInExpanded : isShownInHalf,
    changeEraSliderShown: isExpanded ? setIsShownInExpanded : setIsShownInHalf,
  };
}
