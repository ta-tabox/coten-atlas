"use client";

/**
 * スマホの幅のシートに、era スライダーと、選択が無ければ一覧の区画を切り替えるタブとシリーズの一覧を、選択があればそのシリーズの詳細を入れる部品である。
 * 横断テーマのモードの間は、era スライダーを入れない。
 * シートの段と era スライダーを出すかの状態は持たず、`MapCanvas` が持つ。
 */

import type { ReactNode } from "react";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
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
import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";

type MobileMapSheetProps = {
  stage: SheetStage;
  onStageChange: (stage: SheetStage) => void;
  isEraSliderShown: boolean;
  onEraSliderShownChange: (isShown: boolean) => void;
  onTargetHeightChange: (height: number) => void;
  eraSliderValues: EraSliderValues;
  /** シートの見出しに出す、era スライダーが指す年の範囲。 */
  eraWindowLabel: string;
  list: SeriesListValues;
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  /** 選択が無ければ null で、シートに一覧を入れる。 */
  detail: SeriesDetailValues | null;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/** シートの名前として読み上げに使う文字を、詳細を出しているか（`isDetailShown`）と横断テーマのモードか（`isCrossThemeOpen`）から返す。 */
function getSheetLabel(
  isDetailShown: boolean,
  isCrossThemeOpen: boolean,
): string {
  if (isDetailShown) {
    return "シリーズの詳細";
  }

  return isCrossThemeOpen ? "横断テーマ" : "シリーズ一覧";
}

/** シートを描き、選択の有無に合わせて、タブと一覧か、詳細を中に描く。 */
export default function MobileMapSheet({
  stage,
  onStageChange,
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
  let content: ReactNode;

  if (detail === null) {
    content = (
      <div className="flex min-h-0 flex-1 flex-col pt-1 leading-[1.6]">
        <SeriesPanelBody {...list} onSelect={onSelect} />
      </div>
    );
  } else {
    content = (
      <div className="flex min-h-0 flex-1 flex-col px-5 pt-1 pb-4 leading-[1.7]">
        <SeriesDetailBody
          {...detail}
          onSelect={onSelect}
          navigation={
            <SeriesDetailSheetNavigation
              onBackToList={onDeselect}
              // 横断テーマのモードの間はシートに era スライダーを入れないので、出し直すボタンも出させない。
              hasRestoreEraSliderButton={
                !isEraSliderShown && !list.isCrossThemeOpen
              }
              onShowEraSlider={() => onEraSliderShownChange(true)}
              onCollapse={() => onStageChange(SHEET_STAGE.era)}
            />
          }
          closeButton={null}
        />
      </div>
    );
  }

  return (
    <BottomSheet
      stage={stage}
      onStageChange={onStageChange}
      label={getSheetLabel(detail !== null, list.isCrossThemeOpen)}
      modeTabs={
        detail === null ? (
          <SeriesListModeTabs
            isCrossThemeOpen={list.isCrossThemeOpen}
            seriesOnMapCount={list.seriesOnMap.length}
            crossThemeCount={list.crossThemeSeries.length}
            onCrossThemeOpenChange={onCrossThemeOpenChange}
          />
        ) : null
      }
      eraSlider={
        !list.isCrossThemeOpen && (
          <SheetEraSlider
            {...eraSliderValues}
            isSelected={detail !== null}
            onClose={
              stage === SHEET_STAGE.list
                ? () => onEraSliderShownChange(false)
                : null
            }
          />
        )
      }
      eraWindowLabel={eraWindowLabel}
      // 横断テーマのモードの間は、era スライダーを入れない領域の余白も残さないよう、隠す設定として渡す。
      isEraSliderShown={isEraSliderShown && !list.isCrossThemeOpen}
      hasRestoreEraSliderButton={detail === null && !list.isCrossThemeOpen}
      onEraSliderShownChange={onEraSliderShownChange}
      onTargetHeightChange={onTargetHeightChange}
    >
      {content}
    </BottomSheet>
  );
}
