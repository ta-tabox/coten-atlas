"use client";

/**
 * スマホの幅に、一覧のシートと詳細のシートの 2 枚を置き、選択の有無で入れ替える部品である。
 * 一覧のシートには era スライダーと、一覧の区画を切り替えるタブとシリーズの一覧を、詳細のシートには選択したシリーズの詳細を入れる。
 * 横断テーマのモードの間は、一覧のシートに era スライダーを入れない。
 * 2 枚のシートの段と era スライダーを出すかの状態は持たず、`MapCanvas` が持つ。
 */

import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SheetSwap from "@/components/bottom-sheet/SheetSwap";
import SheetEraSlider from "@/components/era-slider/SheetEraSlider";
import type {
  EraSliderValues,
  SeriesDetailValues,
  SeriesListValues,
} from "@/components/screen/layout-values";
import SeriesDetailBody from "@/components/series-detail/SeriesDetailBody";
import SeriesDetailSheetNavigation from "@/components/series-detail/SeriesDetailSheetNavigation";
import SeriesListModeTabs from "@/components/series-panel/SeriesListModeTabs";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import {
  DETAIL_SHEET_STAGES,
  SHEET_STAGE,
  SHEET_STAGES,
  type SheetStage,
} from "@/lib/map/sheet";

type MobileMapSheetProps = {
  /** 一覧のシートの段で、詳細を出している間も、詳細を閉じたときに戻す段として保つ。 */
  listStage: SheetStage;
  onListStageChange: (stage: SheetStage) => void;
  detailStage: SheetStage;
  onDetailStageChange: (stage: SheetStage) => void;
  isEraSliderShown: boolean;
  onEraSliderShownChange: (isShown: boolean) => void;
  onTargetHeightChange: (height: number) => void;
  eraSliderValues: EraSliderValues;
  /** シートの見出しに出す、era スライダーが指す年の範囲。 */
  eraWindowLabel: string;
  list: SeriesListValues;
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  /** 選択が無ければ null で、一覧のシートを出す。 */
  detail: SeriesDetailValues | null;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/** 一覧のシートと、選択があれば詳細のシートを描き、選択の有無でどちらを出すかを決める。 */
export default function MobileMapSheet({
  listStage,
  onListStageChange,
  detailStage,
  onDetailStageChange,
  isEraSliderShown,
  onEraSliderShownChange,
  onTargetHeightChange,
  eraSliderValues,
  eraWindowLabel,
  list,
  onCrossThemeOpenChange,
  detail,
  onSelect,
  onDeselect,
}: MobileMapSheetProps) {
  const isDetailShown = detail !== null;

  return (
    <>
      <SheetSwap isShown={!isDetailShown}>
        <BottomSheet
          stage={listStage}
          stages={SHEET_STAGES}
          onStageChange={onListStageChange}
          label={list.isCrossThemeOpen ? "横断テーマ" : "シリーズ一覧"}
          testId="bottom-sheet"
          modeTabs={
            <SeriesListModeTabs
              isCrossThemeOpen={list.isCrossThemeOpen}
              seriesOnMapCount={list.seriesOnMap.length}
              crossThemeCount={list.crossThemeSeries.length}
              onCrossThemeOpenChange={onCrossThemeOpenChange}
            />
          }
          eraSlider={
            !list.isCrossThemeOpen && (
              <SheetEraSlider
                {...eraSliderValues}
                isSelected={isDetailShown}
                onClose={
                  listStage === SHEET_STAGE.list
                    ? () => onEraSliderShownChange(false)
                    : null
                }
              />
            )
          }
          eraWindowLabel={eraWindowLabel}
          // 横断テーマのモードの間は、era スライダーを入れない領域の余白も残さないよう、隠す設定として渡す。
          isEraSliderShown={isEraSliderShown && !list.isCrossThemeOpen}
          hasRestoreEraSliderButton={!list.isCrossThemeOpen}
          onEraSliderShownChange={onEraSliderShownChange}
          onTargetHeightChange={onTargetHeightChange}
        >
          <div className="flex min-h-0 flex-1 flex-col pt-1 leading-[1.6]">
            <SeriesPanelBody {...list} onSelect={onSelect} />
          </div>
        </BottomSheet>
      </SheetSwap>

      <SheetSwap isShown={isDetailShown}>
        {detail === null ? null : (
          <BottomSheet
            stage={detailStage}
            stages={DETAIL_SHEET_STAGES}
            onStageChange={onDetailStageChange}
            label="シリーズの詳細"
            testId="detail-sheet"
            modeTabs={null}
            eraSlider={null}
            eraWindowLabel={eraWindowLabel}
            isEraSliderShown={false}
            hasRestoreEraSliderButton={false}
            onEraSliderShownChange={onEraSliderShownChange}
            onTargetHeightChange={onTargetHeightChange}
          >
            <div className="flex min-h-0 flex-1 flex-col px-5 pt-1 pb-4 leading-[1.7]">
              <SeriesDetailBody
                {...detail}
                onSelect={onSelect}
                navigation={
                  <SeriesDetailSheetNavigation onBackToList={onDeselect} />
                }
                closeButton={null}
              />
            </div>
          </BottomSheet>
        )}
      </SheetSwap>
    </>
  );
}
