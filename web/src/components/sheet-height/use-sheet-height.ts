"use client";

/**
 * シートの段ごとの高さを、描いた要素を測って返すフックと、シートの中の部品が測り直しを頼むフックを置く。
 * 段は持たず、使う側が渡す。
 * 要素の測り方は `measure-sheet.ts`、測った値から高さを求める計算は `@/lib/map/sheet-height` が持つ。
 */

import {
  createContext,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import {
  measureSheetHeights,
  readSheetViewport,
} from "@/components/sheet-height/measure-sheet";
import type { SheetStage } from "@/lib/map/sheet";
import {
  getSheetHeightPx,
  getSheetHeightStyle,
  isSheetScrollNeeded,
  type MeasuredSheetHeights,
} from "@/lib/map/sheet-height";

/** シートの中の部品へ、囲むシートを測り直す関数を渡す context で、シートの枠の部品が値を入れる。 */
export const MeasureSheetContext = createContext<() => void>(() => {});

/**
 * 囲んでいるシートに、中身の高さを測り直させる関数を返す。
 * シートの中の部品が自分の state だけを変えてもシートの枠は描き直されず、高さが古いまま残るので、中身の長さを変える部品が描いた後に呼ぶ。
 * シートの外では、何もしない関数を返す。
 */
export function useMeasureSheet(): () => void {
  return useContext(MeasureSheetContext);
}

/** `element` を囲むシートを最も高く広げても中身が収まらず、縦のスクロールが要るなら true を返す。 */
export function isSheetContentOverflowing(element: Element): boolean {
  return element.closest("[data-sheet-content-overflow]") !== null;
}

type ElementRef = RefObject<HTMLElement | null>;

type UseSheetHeightArgs = {
  sheetRef: ElementRef;
  handleRowRef: ElementRef;
  headingRowRef: ElementRef;
  eraContentRef: ElementRef;
  tagFilterRowRef: ElementRef;
};

/**
 * シートの段ごとの高さを返し、描くたびと画面の大きさが変わるたびに測り直す。
 * 返す `getTargetHeight` は段の高さ（px）、`getHeightStyle` はシートの `height` に渡す値を、どちらも段から求める。
 * 返す `measure` は `MeasureSheetContext` に、`isContentOverflowing` はシートの `data-sheet-content-overflow` に渡す。
 */
export function useSheetHeight({
  sheetRef,
  handleRowRef,
  headingRowRef,
  eraContentRef,
  tagFilterRowRef,
}: UseSheetHeightArgs) {
  const [measured, setMeasured] = useState<
    MeasuredSheetHeights & { isContentOverflowing: boolean }
  >({
    closed: 0,
    era: 0,
    content: null,
    isContentOverflowing: false,
  });

  const measure = useCallback(() => {
    const sheet = sheetRef.current;
    const handleRow = handleRowRef.current;

    if (sheet === null || handleRow === null) {
      return;
    }

    const heights = measureSheetHeights({
      sheet,
      handleRow,
      eraStageRows: [
        headingRowRef.current,
        eraContentRef.current,
        tagFilterRowRef.current,
      ],
    });

    const next = {
      ...heights,
      isContentOverflowing: isSheetScrollNeeded(heights, readSheetViewport()),
    };

    setMeasured((previous) =>
      previous.closed === next.closed &&
      previous.era === next.era &&
      previous.content === next.content &&
      previous.isContentOverflowing === next.isContentOverflowing
        ? previous
        : next,
    );
  }, [sheetRef, handleRowRef, headingRowRef, eraContentRef, tagFilterRowRef]);

  // 測った値が変わらなければ state を変えないので、描画のたびに測っても再描画を繰り返さない。
  useLayoutEffect(measure);

  useEffect(() => {
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return {
    measure,
    isContentOverflowing: measured.isContentOverflowing,
    getTargetHeight: useCallback(
      (stage: SheetStage) =>
        getSheetHeightPx(stage, measured, readSheetViewport()),
      [measured],
    ),
    getHeightStyle: (stage: SheetStage) => getSheetHeightStyle(stage, measured),
  };
}
