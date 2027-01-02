"use client";

/**
 * スマホの幅で、シリーズを探す一覧と、選んだシリーズの詳細を、画面の下から引き出すシートで出し、タグの絞り込みを解除するボタンと地図の向きを示すコンパスを地図の上に重ねる部品である。
 * 一覧と詳細は別のシートに入れ、選んでいる間は詳細のシートを一覧のシートの上に出す。
 * シートの段と era スライダーを出すかの状態は持たず、`useMapSelection` が持つ。
 */

import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SheetSwap from "@/components/bottom-sheet/SheetSwap";
import SheetEraSlider from "@/components/era-slider/SheetEraSlider";
import MapCompass from "@/components/map/controls/MapCompass";
import type {
  EraSliderValues,
  SeriesDetailValues,
  SeriesHighlight,
  SeriesListValues,
} from "@/components/screen/layout-values";
import SeriesDetailSheetBody from "@/components/series-detail/SeriesDetailSheetBody";
import SeriesListModeSwitch from "@/components/series-panel/SeriesListModeSwitch";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesPanelTagFilterSection from "@/components/series-panel/SeriesPanelTagFilterSection";
import SeriesPanelTagFilterToggle from "@/components/series-panel/SeriesPanelTagFilterToggle";
import TagFilterClearButton from "@/components/series-panel/TagFilterClearButton";
import type { ContemporarySeriesValues } from "@/lib/series/contemporary-series";
import {
  DETAIL_SHEET_STAGES,
  SHEET_STAGE,
  SHEET_STAGES,
  type SheetStage,
} from "@/lib/sheet/sheet";

type MobileMapSheetProps = {
  /** 一覧のシートの段で、詳細を出している間も、詳細を閉じたときに戻す段として保つ。 */
  listStage: SheetStage;
  onListStageChange: (stage: SheetStage) => void;
  detailStage: SheetStage;
  onDetailStageChange: (stage: SheetStage) => void;
  /** 一覧のシートのいまの段で、era スライダーを出すか。 */
  isEraSliderShown: boolean;
  onEraSliderShownChange: (isShown: boolean) => void;
  onTargetHeightChange: (height: number) => void;
  eraSliderValues: EraSliderValues;
  /** シートの見出しに出す、era スライダーが指す年の範囲。 */
  eraWindowLabel: string;
  list: SeriesListValues;
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  /** 選択が無ければ null で、一覧のシートを出す。 */
  detail: (SeriesDetailValues & ContemporarySeriesValues) | null;
  highlight: SeriesHighlight;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
  /**
   * 地図の上のボタンでタグの絞り込みを解除する処理。
   * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
   */
  onTagsClear: () => boolean;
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
  highlight,
  onSelect,
  onDeselect,
  onTagsClear,
}: MobileMapSheetProps) {
  const isDetailShown = detail !== null;

  // `collapsed` の段では絞り込みのボタンも隠れるので、地図から消えたシリーズがある理由を地図の上で知らせる。
  // 選択中は絞り込みを適用しないので出さない。
  const isClearButtonShown =
    listStage === SHEET_STAGE.collapsed &&
    !isDetailShown &&
    list.selectedTags.length > 0 &&
    !list.isCrossThemeOpen;

  // `expanded` の段では地図がほとんど見えず、横断テーマのモードの間は地図の操作を止めるので、コンパスを出さない。
  const shownStage = isDetailShown ? detailStage : listStage;
  const isCompassShown =
    shownStage !== SHEET_STAGE.expanded && !list.isCrossThemeOpen;

  /** タグの列を開き、タグの列と絞り込んだ一覧が一緒に見える `half` の段へシートを広げる。 */
  function openTagFilter(): void {
    list.onTagFilterOpenChange(true);
    onListStageChange(SHEET_STAGE.half);
  }

  return (
    <>
      {/* シートを下げた指と目線の先に出るよう、シートの上端に付けて動かし、シートとの間には出典表記の一行の分を空ける。 */}
      <div className="absolute bottom-[calc(var(--sheet-height,0px)+--spacing(9))] left-1/2 z-(--z-panel) -translate-x-1/2">
        <TagFilterClearButton
          hasBackdrop
          isShown={isClearButtonShown}
          onClear={onTagsClear}
        />
      </div>

      {/* シートの段を変えても動かないよう、ヘッダーの下に置く。 */}
      {isCompassShown && (
        <div className="absolute top-header right-4 z-(--z-panel) mt-4 animate-panel-in motion-reduce:animate-none">
          <MapCompass />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 z-(--z-panel)">
        <SheetSwap isShown={!isDetailShown} layer="under">
          <BottomSheet
            stage={listStage}
            stages={SHEET_STAGES}
            onStageChange={onListStageChange}
            label={list.isCrossThemeOpen ? "横断テーマ" : "シリーズ一覧"}
            testId="bottom-sheet"
            modeSwitch={
              <SeriesListModeSwitch
                isCompact
                isCrossThemeOpen={list.isCrossThemeOpen}
                seriesOnMapCount={list.seriesOnMap.length}
                crossThemeCount={list.crossThemeSeries.length}
                onCrossThemeOpenChange={onCrossThemeOpenChange}
              />
            }
            lowStageAction={
              <SeriesPanelTagFilterToggle
                isCompact
                isOpen={false}
                onOpenChange={openTagFilter}
                isFiltering={list.selectedTags.length > 0}
              />
            }
            eraSlider={{
              slider: !list.isCrossThemeOpen && (
                <SheetEraSlider
                  {...eraSliderValues}
                  isSelected={isDetailShown}
                  onClose={() => onEraSliderShownChange(false)}
                  // 隠す設定のままシートを広げるときに、縮んでいくスライダーの中で閉じるボタンが広がらないよう、出す設定のときだけ出す。
                  isCloseShown={
                    isEraSliderShown &&
                    (listStage === SHEET_STAGE.half ||
                      listStage === SHEET_STAGE.expanded)
                  }
                />
              ),
              windowLabel: eraWindowLabel,
              // 横断テーマのモードの間は、era スライダーを入れない領域の余白も残さないよう、隠す設定として渡す。
              isShown: isEraSliderShown && !list.isCrossThemeOpen,
              hasRestoreButton: !list.isCrossThemeOpen,
              onShownChange: onEraSliderShownChange,
            }}
            tagFilter={<SeriesPanelTagFilterSection {...list} />}
            onTargetHeightChange={onTargetHeightChange}
          >
            <div className="flex min-h-0 flex-1 flex-col leading-[1.6]">
              <SeriesPanelBody {...list} onSelect={onSelect} />
            </div>
          </BottomSheet>
        </SheetSwap>

        {/* 2 枚は同じ位置に重ね、どちらにも重なりの順位を付けないので、後に置いた詳細のシートが一覧のシートの手前に描かれる。 */}
        <SheetSwap isShown={isDetailShown} layer="over">
          {detail === null ? null : (
            <BottomSheet
              stage={detailStage}
              stages={DETAIL_SHEET_STAGES}
              onStageChange={onDetailStageChange}
              label="シリーズの詳細"
              testId="detail-sheet"
              modeSwitch={null}
              eraSlider={null}
              onTargetHeightChange={onTargetHeightChange}
            >
              <div className="@container flex min-h-0 flex-1 flex-col pt-1 pb-4 leading-[1.7]">
                {/* 別のシリーズへ選択を移したら、選んだタブとスクロールの位置を引き継がずに描き直す。 */}
                <SeriesDetailSheetBody
                  key={detail.series.id}
                  {...detail}
                  eras={eraSliderValues.eras}
                  presentEnd={eraSliderValues.presentEnd}
                  highlight={highlight}
                  stage={detailStage}
                  onStageChange={onDetailStageChange}
                  onSelect={onSelect}
                  onDeselect={onDeselect}
                />
              </div>
            </BottomSheet>
          )}
        </SheetSwap>
      </div>
    </>
  );
}
