"use client";

/**
 * デスクトップの幅で地図の上に重ねる、一覧パネル・era スライダー・地図を拡大・縮小するボタン・詳細カードを、ヘッダーの下の左・下の中央・下の右・ヘッダーの下の右に並べ、一覧パネルを閉じている間はタグの絞り込みを解除するボタンも出し、地図を北が上の向きに固定する部品である。
 * どの値と操作を渡すかは持たず、`MapCanvas` が持つ。
 */

import DesktopEraSlider from "@/components/era-slider/DesktopEraSlider";
import MapNorthLock from "@/components/map/controls/MapNorthLock";
import MapZoomControls from "@/components/map/controls/MapZoomControls";
import type { ViewPadding } from "@/components/map/use-map-viewport";
import HeightMotionBox from "@/components/motion/height/HeightMotionBox";
import PresenceMotionBox from "@/components/motion/presence/PresenceMotionBox";
import type {
  EraSliderValues,
  SeriesDetailValues,
  SeriesHighlight,
  SeriesListValues,
} from "@/components/screen/layout-values";
import SeriesDetailCard from "@/components/series-detail/SeriesDetailCard";
import SeriesPanel from "@/components/series-panel/SeriesPanel";
import TagFilterClearButton from "@/components/series-panel/TagFilterClearButton";
import { isTimedSeries } from "@/lib/schema/series";
import type { ContemporarySeriesValues } from "@/lib/series/contemporary-series";

type DesktopMapOverlaysProps = {
  list: SeriesListValues;
  isPanelOpen: boolean;
  onPanelOpenChange: (isOpen: boolean) => void;
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  eraSliderValues: EraSliderValues;
  viewPadding: ViewPadding;
  /** 選択が無ければ null で、詳細カードを置かない。 */
  detail: (SeriesDetailValues & ContemporarySeriesValues) | null;
  highlight: SeriesHighlight;
  isDetailCardOpen: boolean;
  onDetailCardOpenChange: (isOpen: boolean) => void;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
  /**
   * 地図の上のボタンでタグの絞り込みを解除する処理。
   * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
   */
  onTagsClear: () => boolean;
};

/** デスクトップの幅で地図の上に重ねる部品を、それぞれの決まった位置に描く。 */
export default function DesktopMapOverlays({
  list,
  isPanelOpen,
  onPanelOpenChange,
  onCrossThemeOpenChange,
  eraSliderValues,
  viewPadding,
  detail,
  highlight,
  isDetailCardOpen,
  onDetailCardOpenChange,
  onSelect,
  onDeselect,
  onTagsClear,
}: DesktopMapOverlaysProps) {
  // 一覧パネルを閉じるとタグの列も隠れるので、地図から消えたシリーズがある理由を地図の上で知らせる。
  // 選択中は絞り込みを適用しないので出さない。
  const isClearButtonShown =
    !isPanelOpen &&
    detail === null &&
    list.selectedTags.length > 0 &&
    !list.isCrossThemeOpen;

  // 横断テーマのモードの選択は地図を同じ時代のシリーズに絞らないので、年が分かるシリーズでも一覧を年表に替えない。
  const contemporary =
    detail !== null && isTimedSeries(detail.series) && !list.isCrossThemeOpen
      ? {
          selectedSeries: detail.series,
          contemporarySeries: detail.contemporarySeries,
          adjacentSeries: detail.adjacentSeries,
          eras: eraSliderValues.eras,
          presentEnd: eraSliderValues.presentEnd,
          highlight,
        }
      : null;

  return (
    <>
      <MapNorthLock />
      {/* 解除のボタンは「シリーズ一覧を開く」のボタンの下に置き、開く一覧パネルが上に重なって隠すよう、一覧パネルより先に描く。 */}
      <div className="absolute top-header left-4 z-(--z-panel) mt-16">
        <TagFilterClearButton
          hasBackdrop
          isShown={isClearButtonShown}
          onClear={onTagsClear}
        />
      </div>
      {/* 一覧パネルはヘッダーの下の左に置き、高さを画面の下に重なる era スライダーの上端までに収める。 */}
      <div className="absolute top-header left-4 z-(--z-panel) mt-4 flex max-h-[calc(100dvh-var(--spacing-header)-12rem)] max-w-[calc(100vw-2rem)] flex-col">
        <SeriesPanel
          {...list}
          contemporary={contemporary}
          onCrossThemeOpenChange={onCrossThemeOpenChange}
          onSelect={onSelect}
          onDeselect={onDeselect}
          isOpen={isPanelOpen}
          onOpenChange={onPanelOpenChange}
          // 横断テーマのモードの間は地図を動かさないので、一覧パネルと詳細カードを閉じて地図を広げる操作を出さない。
          isCollapsible={!list.isCrossThemeOpen}
        />
      </div>
      {/* 包みは左端を left-1/2 で画面の中央に置くので、幅を包みに書かないと、包みの幅は画面の幅の半分を上限に縮む。 */}
      <HeightMotionBox className="absolute bottom-10 left-1/2 z-(--z-panel) w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 rounded-box border border-frame bg-paper px-6 py-3 shadow-panel">
        {/* 横断テーマのモードの間は、era スライダーの代わりに、地図と年表がモードの対象外だと知らせる文を置く。 */}
        {list.isCrossThemeOpen ? (
          <div data-cross-theme-notice className="py-1 text-center font-body">
            <p className="text-[0.9rem] font-bold text-heading">
              横断テーマを表示中
            </p>
            <p className="text-[0.8125rem] text-ink-muted">
              時代や地域をまたぐため、地図の点・年表は対象外です
            </p>
          </div>
        ) : (
          // スライダーの下端の年は小さく薄い文字で、枠の余白のままだと下だけ広く見えるので、その分を詰める。
          <div className="-mb-1">
            <DesktopEraSlider
              {...eraSliderValues}
              selectedSeries={detail?.series ?? null}
              onDeselect={onDeselect}
            />
          </div>
        )}
      </HeightMotionBox>
      {/* 横断テーマのモードの間は地図の操作を止めるので、地図を動かすボタンも出さない。 */}
      {/* 画面の下端との間には、出典表記の一行の分を空ける。 */}
      {!list.isCrossThemeOpen && (
        <div className="absolute right-4 bottom-8 z-(--z-panel)">
          <MapZoomControls viewPadding={viewPadding} />
        </div>
      )}
      {/* 詳細カードは、下の中央の era スライダーと下の右の地図を動かすボタンに重ならないよう、一覧パネルと同じ高さで止める。 */}
      <PresenceMotionBox className="absolute top-header right-4 z-(--z-panel) mt-4 flex max-h-[calc(100dvh-var(--spacing-header)-12rem)] max-w-[calc(100vw-2rem)] origin-top-right flex-col items-end">
        {detail === null ? null : (
          <SeriesDetailCard
            {...detail}
            onSelect={onSelect}
            isOpen={isDetailCardOpen}
            onOpenChange={onDetailCardOpenChange}
            isCollapsible={!list.isCrossThemeOpen}
          />
        )}
      </PresenceMotionBox>
    </>
  );
}
