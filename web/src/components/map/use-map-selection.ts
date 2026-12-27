"use client";

/**
 * 選択中のシリーズ・横断テーマのモード・スマホの幅のシートの段・デスクトップの幅の詳細カードの開閉を、一緒に変えるフックを置く。
 * 例: 地図のシリーズを選んでいる間に横断テーマのモードに入ると、選択を外し、一覧のシートを `expanded` の段にする。
 *
 * 選択中のシリーズの id は `useUrlState` が持ち、このフックは受け取って書き換えるだけにする。
 * 地図の中心の移動・era スライダーの位置・地図に重ねた候補の一覧とツールチップは持たず、`MapCanvas` が配線する。
 */

import { useState } from "react";
import { type ListSheet, useListSheet } from "@/components/map/use-list-sheet";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
} from "@/lib/schema/series";
import { SHEET_STAGE, type SheetStage } from "@/lib/sheet/sheet";

type UseMapSelectionArgs = {
  seriesList: SeriesList;
  isDesktop: boolean;
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  setSelectedSeriesId: (seriesId: string | null) => void;
};

/** `useMapSelection` が返す、選択と一緒に変わる状態と、それを変える関数。 */
type MapSelection = {
  /** 選択が無いか、`selectedSeriesId` のシリーズが `seriesList` に無ければ null。 */
  selectedSeries: Series | null;
  isCrossThemeOpen: boolean;
  /**
   * デスクトップの幅の詳細カードを開いているか。
   * カードを閉じても選択は外れず、シリーズを選ぶたびに開き直す。
   */
  isDetailCardOpen: boolean;
  changeDetailCardOpen: (isOpen: boolean) => void;
  /** 詳細のシートを出している間も、詳細を閉じたときに戻す段を保つ。 */
  listSheet: ListSheet;
  detailSheetStage: SheetStage;
  changeDetailSheetStage: (stage: SheetStage) => void;
  /** 選択したシリーズを返し、`seriesList` に無い id なら null を返す。 */
  select: (seriesId: string) => Series | null;
  deselect: () => void;
  changeCrossThemeOpen: (isOpen: boolean) => void;
};

/**
 * 選択・モード・シートの段・詳細カードの開閉と、それらを一緒に変える関数を返す。
 * 位置なしのシリーズを選択中にして始めると、モードに入った状態で始める。
 */
export function useMapSelection({
  seriesList,
  isDesktop,
  selectedSeriesId,
  setSelectedSeriesId,
}: UseMapSelectionArgs): MapSelection {
  const selectedSeries = findSeries(seriesList, selectedSeriesId);

  const [isCrossThemeOpen, setIsCrossThemeOpen] = useState(
    () => selectedSeries?.anchor === ANCHOR_UNLOCATED,
  );
  const [isDetailCardOpen, setIsDetailCardOpen] = useState(true);
  const listSheet = useListSheet(isCrossThemeOpen);
  const [detailSheetStage, setDetailSheetStage] = useState<SheetStage>(
    SHEET_STAGE.half,
  );

  /**
   * `seriesId` のシリーズを選択し、デスクトップの幅では閉じていた詳細カードを開き直し、スマホの幅では詳細のシートを `half` の段で開く。
   *
   * 位置なしのシリーズを選ぶと横断テーマのモードに入り、代表点を持つシリーズを選ぶとモードから出る。
   * モードに入ったときは、スマホの幅の一覧のシートを `expanded` の段にして、詳細を閉じたときの戻り先にする。
   */
  function select(seriesId: string): Series | null {
    const selected = findSeries(seriesList, seriesId);
    const isUnlocated = selected?.anchor === ANCHOR_UNLOCATED;

    setSelectedSeriesId(seriesId);
    setIsDetailCardOpen(true);
    setIsCrossThemeOpen(isUnlocated);

    if (!isDesktop) {
      setDetailSheetStage(SHEET_STAGE.half);
    }

    if (isUnlocated && !isCrossThemeOpen) {
      listSheet.expandCrossTheme();
    }

    return selected;
  }

  /**
   * 選択を外し、`isOpen` が true なら横断テーマのモードに入り、false ならモードから出る。
   * モードに入るときは、スマホの幅の一覧のシートを `expanded` の段にして横断テーマの一覧を見せる。
   * モードから出ると、スマホの幅の一覧のシートは、モードに入る前の段に戻る。
   */
  function changeCrossThemeOpen(isOpen: boolean): void {
    if (selectedSeriesId !== null) {
      setSelectedSeriesId(null);
    }

    setIsCrossThemeOpen(isOpen);

    if (isOpen) {
      listSheet.expandCrossTheme();
    }
  }

  return {
    selectedSeries,
    isCrossThemeOpen,
    isDetailCardOpen,
    changeDetailCardOpen: setIsDetailCardOpen,
    listSheet,
    detailSheetStage,
    changeDetailSheetStage: setDetailSheetStage,
    select,
    deselect: () => setSelectedSeriesId(null),
    changeCrossThemeOpen,
  };
}

/** `seriesList` から id が `seriesId` のシリーズを探し、無ければ null を返す。 */
function findSeries(
  seriesList: SeriesList,
  seriesId: string | null,
): Series | null {
  return seriesList.find((series) => series.id === seriesId) ?? null;
}
