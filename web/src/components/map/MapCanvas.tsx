"use client";

/**
 * 地図の画面を組み立てる。
 * ベースマップを画面いっぱいに描き、その上に重ねる部品を子に並べる。
 *
 * 画面の複数の部品が読む状態はこのコンポーネントが持ち、子へは props で渡す。
 */

import { useMemo, useRef, useState } from "react";
import type {
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import MapLibreMap from "react-map-gl/maplibre";
import BasemapErrorCover from "@/components/map/basemap/BasemapErrorCover";
import { useBasemapFailure } from "@/components/map/basemap/use-basemap-failure";
import { useBasemapStyle } from "@/components/map/basemap/use-basemap-style";
import DesktopMapOverlays from "@/components/map/DesktopMapOverlays";
import SeriesLayers from "@/components/map/layers/SeriesLayers";
import { useClusters } from "@/components/map/layers/use-clusters";
import MobileMapSheet from "@/components/map/MobileMapSheet";
import SelectionParticles from "@/components/map/motion/SelectionParticles";
import { usePointMotion } from "@/components/map/motion/use-point-motion";
import { usePointPresence } from "@/components/map/motion/use-point-presence";
import { useSelectionChange } from "@/components/map/motion/use-selection-change";
import { useHoverTooltip } from "@/components/map/pointer/use-hover-tooltip";
import { useOverlapCandidates } from "@/components/map/pointer/use-overlap-candidates";
import { useListSheet } from "@/components/map/use-list-sheet";
import { useMapViewport } from "@/components/map/use-map-viewport";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
import {
  type EraSliderValues,
  getSeriesDetailValues,
  type SeriesListValues,
} from "@/components/screen/layout-values";
import { HEADER_HEIGHT_PX } from "@/components/screen/panel-layout";
import { useEpisodes } from "@/components/screen/use-episodes";
import { useIsDesktop } from "@/components/screen/use-is-desktop";
import { useUrlState } from "@/components/screen/use-url-state";
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
import SeriesTooltipOverlay from "@/components/series-tooltip/SeriesTooltipOverlay";
import SiteHeader from "@/components/site-header/SiteHeader";
import { getEraWindow, getLockedWindow } from "@/lib/era/window";
import { formatTimeRange } from "@/lib/format";
import {
  INITIAL_VIEW_STATE,
  MAP_WORKER_URL,
  PUBLIC_MAP_MAX_ZOOM,
} from "@/lib/map/config";
import { getContemporarySeries } from "@/lib/map/contemporary-series";
import {
  getInitialCenter,
  getInitialEraPosition,
} from "@/lib/map/initial-view";
import { CLUSTER_UNDERLAY_LAYER } from "@/lib/map/layers/cluster";
import {
  getLocusColors,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
} from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import {
  findAnchorLocus,
  lociForSeries,
  type MapLocusCollection,
} from "@/lib/map/loci";
import {
  listCrossThemeSeries,
  listSelectionPanelSeries,
} from "@/lib/map/series-panel";
import { SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";
import { getPanelTags, getTaggedSeries } from "@/lib/map/tag-filter";
import type { EraList } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
} from "@/lib/schema/series";

type MapCanvasProps = {
  loci: MapLocusCollection;
  /**
   * シリーズの全件。
   * 地図のクリックが返すのは `Locus` なので、`seriesId` に一致する `Series` をこの配列から検索する。
   */
  seriesList: SeriesList;
  eras: EraList;
  /** `end` が `ERA_END_PRESENT` の era の右端に置く年。 */
  presentEnd: number;
};

/** ベースマップの上に、上端のヘッダー・`loci` の代表点・`seriesList` の一覧・`eras` の era スライダー・選択したシリーズの詳細カードを重ねて描く。 */
export default function MapCanvas({
  loci,
  seriesList,
  eras,
  presentEnd,
}: MapCanvasProps) {
  const mapRef = useRef<MapRef>(null);
  const mapStyle = useBasemapStyle();
  const { selectedSeriesId, setSelectedSeriesId, eraPosition, setEraPosition } =
    useUrlState({
      seriesList,
      eras,
      presentEnd,
      fallbackEraPosition: getInitialEraPosition(eras),
      onHistorySelect: select,
    });

  // 絞り込みに使うタグは、選択中のシリーズと別の state に持ち、どちらを変えてももう片方は変えない。
  // 選択中は、選択中のシリーズと同じ時代のシリーズをすべて見せるので絞り込みを効かせず、選択を外すと元の絞り込みへ戻す。
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // タグの絞り込みの列を開いているか。
  // 画面の幅が変わって一覧の部品が入れ替わっても開閉を保つため、両方の幅の部品の親であるこの部品が持つ。
  const [isTagFilterOpen, setIsTagFilterOpen] = useState(false);

  const [isPanelOpen, setIsPanelOpen] = useState(true);

  // 横断テーマのモードか。
  // URL が位置なしのシリーズを指して開いたときは、モードに入った状態で開く。
  const [isCrossThemeOpen, setIsCrossThemeOpen] = useState(
    () =>
      seriesList.find((series) => series.id === selectedSeriesId)?.anchor ===
      ANCHOR_UNLOCATED,
  );

  // デスクトップの幅の詳細カードを閉じても選択は外さないので、カードを開いているかを選択と別の state に持つ。
  // シリーズを選ぶたびに開き直す。
  const [isDetailCardOpen, setIsDetailCardOpen] = useState(true);

  // 横断テーマのモードの間は地図に見せるものが無いので、スマホの幅の一覧のシートを `full` の段にする。
  // 一覧のシートの段は詳細のシートを出している間も保ち、詳細を閉じたときに同じ段で戻す。
  const listSheet = useListSheet(isCrossThemeOpen);
  const [detailSheetStage, setDetailSheetStage] = useState<SheetStage>(
    SHEET_STAGE.list,
  );

  const [sheetTargetHeightPx, setSheetTargetHeightPx] = useState(0);

  const [isHoveringLocus, setIsHoveringLocus] = useState(false);

  // 画面に何か所も現れる同じ代表点のうち、押した点から粒を飛ばすために持つ。
  const [pressedLongitude, setPressedLongitude] = useState<number | null>(null);

  const episodes = useEpisodes();
  const isDesktop = useIsDesktop();
  const { isBasemapFailed, reportMapError } = useBasemapFailure();
  const overlap = useOverlapCandidates({ mapRef, seriesList });
  const hover = useHoverTooltip({ mapRef, seriesList });

  const selectedSeries: Series | null =
    seriesList.find((series) => series.id === selectedSeriesId) ?? null;
  const isDetailCardShown = selectedSeries !== null && isDetailCardOpen;

  const { viewPadding, syncPadding, panToSelection } = useMapViewport({
    mapRef,
    isDesktop,
    isPanelOpen,
    isDetailCardOpen: isDetailCardShown,
    sheetTargetHeightPx,
  });

  // 選択時のアニメーションは、この選択の変化（`change`）を受ける二か所で描く。
  // 点の芯と輪は地図のレイヤの paint を書き換える `usePointMotion`、飛び散る粒は地図に重ねた要素の `SelectionParticles`（下の JSX）が描く。
  // 地図のクリック・候補の一覧・シリーズの一覧のどこから選んでも、どちらもこの変化だけから始める。
  const change = useSelectionChange({
    loci,
    selectedSeries,
    pressedLongitude,
  });

  usePointMotion({ mapRef, change });

  const eraWindow = getEraWindow({
    position: eraPosition,
    eras,
    presentEnd,
    selectedSeries,
  });
  const contemporarySeries = getContemporarySeries(seriesList, selectedSeries);

  // era の位置が変わるたびに、`<Source>` が事物の GeoJSON 全件を深く比べずに済むよう、絞り込んだ事物はタグが変わるまで同じ参照を保つ。
  const taggedSeries = useMemo(
    () =>
      selectedSeries === null
        ? getTaggedSeries(seriesList, selectedTags)
        : seriesList,
    [seriesList, selectedTags, selectedSeries],
  );
  const taggedLoci = useMemo(
    () => lociForSeries(loci, taggedSeries),
    [loci, taggedSeries],
  );

  // 横断テーマのモードの間は、地図の点をすべて消す。
  const lociOnMap = useMemo(
    () => (isCrossThemeOpen ? lociForSeries(loci, []) : taggedLoci),
    [isCrossThemeOpen, loci, taggedLoci],
  );

  // 横断テーマのモードの間の選択は地図に出ないシリーズなので、地図のタブに添える件数は選択が無いときの一覧から数える。
  const seriesOnMap = listSelectionPanelSeries({
    seriesList: taggedSeries,
    loci: taggedLoci,
    currentWindow: eraWindow,
    selectedSeries: isCrossThemeOpen ? null : selectedSeries,
    contemporarySeries,
  });

  // 芯と淡い円のレイヤと、描く事物が入れ替わるときの点が現れる・消える動きは、同じ事物と色を受け取る。
  const locusColors = getLocusColors({
    currentWindow: eraWindow,
    loci: lociOnMap,
    selectedSeries,
    contemporarySeries,
  });

  const { clusters, singleLocusColors, updateZoom } = useClusters({
    mapRef,
    loci: lociOnMap,
    locusColors,
    selectedSeriesId,
  });

  usePointPresence({
    mapRef,
    locusColors: singleLocusColors,
    selectedSeriesId,
  });

  /**
   * `seriesId` のシリーズを選択し、代表点を持つならその代表点を、ヘッダー・一覧パネル・詳細カード・シートに隠れない領域の中央へ移す。
   * デスクトップの幅では閉じていた詳細カードも開き直して一覧パネルと詳細カードの間の中央へ移し、スマホの幅では詳細のシートを `list` の段で開き、ヘッダーと `list` の段のシートの間の中央へ移す。
   *
   * 位置なしのシリーズを選ぶと横断テーマのモードに入り、代表点を持つシリーズを選ぶとモードから出る。
   * モードに入ったときは、スマホの幅の一覧のシートを `full` の段にして、詳細を閉じたときの戻り先にする。
   *
   * 地図のクリック・候補の一覧・シリーズの一覧・関連するシリーズ・ブラウザの戻るのどこから選んでも、この関数だけを呼ぶ。
   */
  function select(seriesId: string, longitude: number | null = null): void {
    const clicked = seriesList.find((series) => series.id === seriesId);
    const isUnlocated = clicked?.anchor === ANCHOR_UNLOCATED;

    setSelectedSeriesId(seriesId);
    setPressedLongitude(longitude);
    setIsDetailCardOpen(true);
    setIsCrossThemeOpen(isUnlocated);

    if (!isDesktop) {
      setDetailSheetStage(SHEET_STAGE.list);
    }

    if (isUnlocated && !isCrossThemeOpen) {
      listSheet.expandCrossTheme();
    }

    const anchor =
      clicked === undefined ? null : findAnchorLocus(loci, clicked);

    if (anchor === null) {
      return;
    }

    panToSelection(anchor.geometry.coordinates, longitude);
  }

  // 一覧の行と関連するシリーズの行は、選ぶと押した行が画面から消えるか一覧の先頭へ移るので、波が見える間だけ選択を待たせる。
  const { press: selectAfterPress } = useDelayedPress(select);

  // 選択を解除すると、押した「選択を解除」のボタンも消えるので、波が見える間だけ待たせる。
  const { press: deselectAfterPress } = useDelayedPress<void>(() =>
    setSelectedSeriesId(null),
  );

  // 地図の上の解除のボタンも、解除すると消えるので、波が見える間だけ待たせる。
  const { press: clearTagsAfterPress } = useDelayedPress<void>(() =>
    setSelectedTags([]),
  );

  /**
   * 地図のクリックが当たった代表点が 1 シリーズなら、そのシリーズを選ぶ。
   * 2 シリーズ以上が重なっているか、どの代表点にも当たらなければ、選択を変えない。
   * 重なっていれば候補の一覧を出す。
   *
   * 選択中に地図の空きを押す操作は、同じ時代のほかの点を見るための移動やダブルクリックの拡大の一部なので、選択を外す操作にしない。
   */
  function selectFromMap(event: MapLayerMouseEvent): void {
    if (isCrossThemeOpen) {
      return;
    }

    const seriesIds = overlap.openCandidatesAt(event);

    if (seriesIds.length !== 1) {
      return;
    }

    select(seriesIds[0], event.lngLat.lng);
  }

  /** 利用者の操作で地図が動き始めたとき、地図に重ねた候補の一覧とツールチップを閉じる。 */
  function closeOverlaysOnUserMove(event: ViewStateChangeEvent): void {
    overlap.closeOnUserMove(event);
    hover.clearOnUserMove(event);
  }

  /** 地図が動くたびに、地図に重ねた候補の一覧とツールチップが指す代表点の位置を取り直す。 */
  function updateOverlayAnchors(): void {
    overlap.updateAnchor();
    hover.updateAnchor();
  }

  /** マウスが代表点から離れたとき、カーソルの形を戻してツールチップを消す。 */
  function leaveLocus(): void {
    setIsHoveringLocus(false);
    hover.clear();
  }

  /**
   * 選択が無いときだけ、era スライダーの位置を `position` へ動かす。
   * 選択中は窓を選択中のシリーズの期間に固定するので、スライダーを動かしても位置を変えない。
   */
  function moveEraPosition(position: number): void {
    if (selectedSeries === null) {
      setEraPosition(position);
    }
  }

  /**
   * 選択を外し、`isOpen` が true なら横断テーマのモードに入り、false ならモードから出る。
   * モードに入るときは、地図に重ねた候補の一覧とツールチップを閉じ、スマホの幅ではシートを `full` の段にして横断テーマの一覧を見せる。
   * モードから出ると、スマホの幅のシートは、モードに入る前の段に戻る。
   */
  function changeCrossThemeOpen(isOpen: boolean): void {
    if (selectedSeriesId !== null) {
      setSelectedSeriesId(null);
    }

    setIsCrossThemeOpen(isOpen);

    if (!isOpen) {
      return;
    }

    overlap.close();
    hover.clear();
    listSheet.expandCrossTheme();
  }

  /** 候補の一覧の行で選んだシリーズを選択し、候補の一覧を閉じる。 */
  function selectFromCandidates(seriesId: string): void {
    overlap.close();
    select(seriesId, overlap.view?.longitude ?? null);
  }

  if (mapStyle === null) {
    return null;
  }

  const crossThemeSeries = listCrossThemeSeries(taggedSeries);

  const list: SeriesListValues = {
    seriesOnMap,
    crossThemeSeries,
    isCrossThemeOpen,
    selectedSeriesId,
    tags: getPanelTags(
      isCrossThemeOpen ? crossThemeSeries : seriesOnMap,
      selectedTags,
    ),
    selectedTags,
    onSelectedTagsChange: setSelectedTags,
    isTagFilterOpen,
    onTagFilterOpenChange: setIsTagFilterOpen,
  };

  // 横断テーマのモードの間は、地図を淡い層で覆うのに加えて、キーボードとタッチの操作も地図に届かないようにする。
  const isMapInteractive = !isCrossThemeOpen;

  const detail = getSeriesDetailValues({
    loci,
    seriesList,
    episodes,
    selectedSeries,
    contemporarySeries,
  });

  // era スライダーはデスクトップの幅とスマホの幅で置く場所と見出しが違うので、どちらの幅でも同じ props だけをまとめる。
  const eraSliderValues: EraSliderValues = {
    eras,
    presentEnd,
    position: eraPosition,
    onPositionChange: moveEraPosition,
    lockedWindow: getLockedWindow(selectedSeries, eraWindow),
  };

  // react-map-gl は maplibre 本体を実行時に動的 import するので、プリレンダでは空のコンテナだけが出る。
  // MapLibreMap を next/dynamic の ssr: false で包まなくてよい。
  return (
    <MapLibreMap
      ref={mapRef}
      // attributionControl に false を渡さない。
      // OpenFreeMap は `OpenFreeMap © OpenMapTiles Data from OpenStreetMap` の表示を利用条件にしており、false を渡すと AttributionControl ごと表示が消えて規約違反になる。
      // compact を false にして、幅の狭い地図でも、ⓘ のボタンに隠さず全文を常に出す。
      attributionControl={{ compact: false }}
      mapStyle={mapStyle}
      initialViewState={{
        ...INITIAL_VIEW_STATE,
        ...getInitialCenter(loci, selectedSeries),
        padding: viewPadding,
      }}
      maxZoom={PUBLIC_MAP_MAX_ZOOM}
      dragPan={isMapInteractive}
      // デスクトップの幅では、`DesktopMapOverlays` の `MapNorthLock` がタッチとキーボードで回す操作も止める。
      dragRotate={isMapInteractive && !isDesktop}
      scrollZoom={isMapInteractive}
      boxZoom={isMapInteractive}
      doubleClickZoom={isMapInteractive}
      touchZoomRotate={isMapInteractive}
      // 傾きを戻すボタンを置かないので、どの操作でも傾けさせない。
      touchPitch={false}
      maxPitch={0}
      keyboard={isMapInteractive}
      workerUrl={MAP_WORKER_URL}
      // MapLibreMap は container の `className` を受け取らないので、寸法だけは Tailwind のユーティリティでなく style で渡す。
      style={{ width: "100%", height: "100dvh" }}
      interactiveLayerIds={[
        SERIES_UNDERLAY_LAYER.id,
        SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
        CLUSTER_UNDERLAY_LAYER.id,
      ]}
      onZoomEnd={updateZoom}
      onClick={selectFromMap}
      onMoveStart={closeOverlaysOnUserMove}
      onMove={updateOverlayAnchors}
      onMouseMove={hover.showTooltipAt}
      onLoad={syncPadding}
      onError={reportMapError}
      // onMouseEnter と onMouseLeave は、interactiveLayerIds のレイヤの Locus に入った時と出た時にだけ呼ばれる。
      // cursor を undefined にすると、react-map-gl は canvas の style.cursor を空にし、MapLibre の既定の grab に戻す。
      cursor={isHoveringLocus ? "pointer" : undefined}
      onMouseEnter={() => setIsHoveringLocus(true)}
      onMouseLeave={leaveLocus}
    >
      <SeriesLayers
        loci={lociOnMap}
        currentWindow={eraWindow}
        selectedSeries={selectedSeries}
        locusColors={singleLocusColors}
        clusters={clusters}
      />

      {/* ヘッダーは地図の上端の全幅に置く。デスクトップの幅の一覧パネルと詳細カードはヘッダーの下から並べる。 */}
      {/* パネルとカードの上端と最大の高さは、ヘッダーの高さのトークン `--spacing-header` を参照する。 */}
      <div className="absolute inset-x-0 top-0 z-(--z-header)">
        <SiteHeader />
      </div>

      {isBasemapFailed && (
        <div className="absolute inset-0 z-(--z-map-cover)">
          <BasemapErrorCover />
        </div>
      )}

      {isCrossThemeOpen && (
        <div
          data-cross-theme-veil
          aria-hidden="true"
          className="absolute inset-0 z-(--z-map-cover) bg-paper/60 backdrop-grayscale"
        />
      )}

      {/* スマホの幅では era スライダーの代わりに、ヘッダーの下の中央へ、地図と年表がモードの対象外だと知らせる文を置く。 */}
      {!isDesktop && isCrossThemeOpen && (
        <p
          data-cross-theme-notice
          className="absolute top-header left-1/2 z-(--z-panel) mt-7 -translate-x-1/2 rounded-full border border-rule bg-paper px-3 py-1 font-body text-[0.8125rem] whitespace-nowrap text-ink-muted shadow-sm"
        >
          横断テーマ（地図・年表は対象外）
        </p>
      )}

      {isDesktop ? (
        <DesktopMapOverlays
          list={list}
          isPanelOpen={isPanelOpen}
          onPanelOpenChange={setIsPanelOpen}
          onCrossThemeOpenChange={changeCrossThemeOpen}
          eraSliderValues={eraSliderValues}
          viewPadding={viewPadding}
          detail={detail}
          isDetailCardOpen={isDetailCardOpen}
          onDetailCardOpenChange={setIsDetailCardOpen}
          onSelect={selectAfterPress}
          onDeselect={() => deselectAfterPress()}
          onTagsClear={() => clearTagsAfterPress()}
        />
      ) : (
        <MobileMapSheet
          listStage={listSheet.stage}
          onListStageChange={listSheet.changeStage}
          detailStage={detailSheetStage}
          onDetailStageChange={setDetailSheetStage}
          isEraSliderShown={listSheet.isEraSliderShown}
          onEraSliderShownChange={listSheet.changeEraSliderShown}
          onTargetHeightChange={setSheetTargetHeightPx}
          eraSliderValues={eraSliderValues}
          eraWindowLabel={formatTimeRange(eraWindow)}
          list={list}
          onCrossThemeOpenChange={changeCrossThemeOpen}
          detail={detail}
          onSelect={selectAfterPress}
          onDeselect={() => deselectAfterPress()}
          onTagsClear={() => clearTagsAfterPress()}
        />
      )}

      {/* 選択時のアニメーションのうち、飛び散る粒を描く。点の芯と輪は `usePointMotion` が動かす。 */}
      <SelectionParticles change={change} />

      {/* ツールチップは代表点の上に置き、候補の一覧が開いている間は出さない。 */}
      {hover.view !== null && overlap.view === null && (
        <SeriesTooltipOverlay
          series={hover.view.series}
          anchor={hover.view.anchor}
          topClearance={HEADER_HEIGHT_PX}
          leftClearance={viewPadding.left}
          rightClearance={viewPadding.right}
        />
      )}

      {/* 候補の一覧は、重なった代表点のそばに置き、重なりの段が `--z-map-floating` なので、シート・パネル・ヘッダーより奥に描く。 */}
      {overlap.view !== null && (
        <SeriesCandidateOverlay
          key={overlap.view.id}
          candidates={overlap.view.candidates}
          anchor={overlap.view.anchor}
          topClearance={HEADER_HEIGHT_PX}
          bottomClearance={viewPadding.bottom}
          leftClearance={viewPadding.left}
          rightClearance={viewPadding.right}
          onSelect={selectFromCandidates}
          onClose={overlap.close}
        />
      )}
    </MapLibreMap>
  );
}
