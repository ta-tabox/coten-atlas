"use client";

/**
 * スマホの幅の一覧のシートの段と、その段で era スライダーを出すかを持つフックを置く。
 */

import { useState } from "react";
import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";

/** `useListSheet` が返す、一覧のシートの状態と、それを変える関数。 */
type ListSheet = {
  stage: SheetStage;
  changeStage: (stage: SheetStage) => void;
  /** いまの段で era スライダーを出すかで、シートは `list` と `full` の段だけをこの値で出し分ける。 */
  isEraSliderShown: boolean;
  /** いまの段で era スライダーを出すかを変える。 */
  changeEraSliderShown: (isShown: boolean) => void;
};

/**
 * 一覧のシートの段を `initialStage` から始めて持つ。
 *
 * `full` の段は一覧を広く見せる段なので、era スライダーを出すかを `list` の段と別に持ち、`full` の段へ広げるたびに隠した状態から始める。
 */
export function useListSheet(initialStage: SheetStage): ListSheet {
  const [stage, setStage] = useState(initialStage);
  const [isShownInList, setIsShownInList] = useState(true);
  const [isShownInFull, setIsShownInFull] = useState(false);
  const isFull = stage === SHEET_STAGE.full;

  function changeStage(next: SheetStage): void {
    setStage(next);

    if (next !== SHEET_STAGE.full) {
      setIsShownInFull(false);
    }
  }

  return {
    stage,
    changeStage,
    isEraSliderShown: isFull ? isShownInFull : isShownInList,
    changeEraSliderShown: isFull ? setIsShownInFull : setIsShownInList,
  };
}
