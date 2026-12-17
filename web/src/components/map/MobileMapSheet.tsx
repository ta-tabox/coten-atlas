"use client";

/**
 * スマホの幅で地図の下端に置くシートに、era スライダーと、選択が無ければシリーズの一覧を、選択があればそのシリーズの詳細を入れる部品を置く。
 * シートの段と era スライダーを出すかの状態は持たず、`MapCanvas` が持つ。
 */

import type { ReactNode } from "react";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SheetEraSlider from "@/components/era-slider/SheetEraSlider";
import type {
  EraSliderValues,
  SeriesDetailValues,
  SeriesListValues,
} from "@/components/map/overlay-values";
import SeriesDetailBody from "@/components/series-detail/SeriesDetailBody";
import SeriesDetailSheetNavigation from "@/components/series-detail/SeriesDetailSheetNavigation";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";

type MobileMapSheetProps = {
  stage: SheetStage;
  onStageChange: (stage: SheetStage) => void;
  isEraSliderShown: boolean;
  onEraSliderShownChange: (isShown: boolean) => void;
  onTargetHeightChange: (height: number) => void;
  eraSlider: EraSliderValues;
  /** シートの見出しに出す、era スライダーが指す年の範囲。 */
  eraWindowLabel: string;
  list: SeriesListValues;
  /** 選択が無ければ null で、シートに一覧を入れる。 */
  detail: SeriesDetailValues | null;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/** シートを地図の下端の全幅に置き、選択の有無に合わせて一覧か詳細を中に描く。 */
export default function MobileMapSheet({
  stage,
  onStageChange,
  isEraSliderShown,
  onEraSliderShownChange,
  onTargetHeightChange,
  eraSlider,
  eraWindowLabel,
  list,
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
              isEraSliderShown={isEraSliderShown}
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
    // era スライダーはシートの中に置く。
    <div className="absolute inset-x-0 bottom-0 z-10">
      <BottomSheet
        stage={stage}
        onStageChange={onStageChange}
        label={detail === null ? "シリーズ一覧" : "シリーズの詳細"}
        eraSlider={
          <SheetEraSlider
            {...eraSlider}
            isSelected={detail !== null}
            // era スライダーを閉じる操作は、シートが `list` の段にいるときだけ出す。
            onClose={
              stage === SHEET_STAGE.list
                ? () => onEraSliderShownChange(false)
                : null
            }
          />
        }
        eraWindowLabel={eraWindowLabel}
        isEraSliderShown={isEraSliderShown}
        hasRestoreEraSliderButton={detail === null}
        onEraSliderShownChange={onEraSliderShownChange}
        onTargetHeightChange={onTargetHeightChange}
      >
        {content}
      </BottomSheet>
    </div>
  );
}
