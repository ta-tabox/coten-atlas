"use client";

/**
 * 地図の画面を組み立てる。
 * ベースマップを画面いっぱいに描き、その上に重ねる部品を子に並べる。
 *
 * 画面の複数の部品が読む状態はこのコンポーネントか、状態を持つフック（`useUrlState`・`useMapSelection` など）が持ち、子へは props で渡す。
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
import { usePointHighlight } from "@/components/map/motion/use-point-highlight";
import { usePointMotion } from "@/components/map/motion/use-point-motion";
import { usePointPresence } from "@/components/map/motion/use-point-presence";
import { useSelectionChange } from "@/components/map/motion/use-selection-change";
import { useHoverTooltip } from "@/components/map/pointer/use-hover-tooltip";
import { useOverlapCandidates } from "@/components/map/pointer/use-overlap-candidates";
import { useMapSelection } from "@/components/map/use-map-selection";
import { useMapViewport } from "@/components/map/use-map-viewport";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
import {
  type EraSliderValues,
  getSeriesDetailValues,
  type SeriesHighlight,
  type SeriesListValues,
} from "@/components/screen/layout-values";
import { HEADER_HEIGHT_PX } from "@/components/screen/panel-layout";
import { useEpisodes } from "@/components/screen/use-episodes";
import { useIsDesktop } from "@/components/screen/use-is-desktop";
import { useUrlState } from "@/components/screen/use-url-state";
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
import SeriesTooltipOverlay from "@/components/series-tooltip/SeriesTooltipOverlay";
import SiteHeader from "@/components/site-header/SiteHeader";
import type { EraScale } from "@/lib/era/scale";
import { getEraWindow, getLockedWindow } from "@/lib/era/window";
import { formatTimeRange } from "@/lib/format";
import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";
import {
  DESKTOP_INITIAL_VIEW_STATE,
  INITIAL_VIEW_STATE,
  MAP_WORKER_URL,
  PUBLIC_MAP_MAX_ZOOM,
} from "@/lib/map/config";
import { getHighlightTargets } from "@/lib/map/highlight-targets";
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
import type { SeriesList } from "@/lib/schema/series";
import { getSeriesSelection } from "@/lib/series/contemporary-series";
import {
  listCrossThemeSeries,
  listSeriesOnMap,
} from "@/lib/series/series-panel";
import { getPanelTags, getTaggedSeries } from "@/lib/series/tag-filter";

type MapCanvasProps = EraScale & {
  loci: MapLocusCollection;
  /**
   * シリーズの全件。
   * 地図のクリックが返すのは `Locus` なので、`seriesId` に一致する `Series` をこの配列から検索する。
   */
  seriesList: SeriesList;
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
      onHistorySelect: selectAndPan,
    });

  // 絞り込みに使うタグは、選択中のシリーズと別の state に持ち、どちらを変えてももう片方は変えない。
  // 選択中は、選択中のシリーズと同じ時代のシリーズをすべて見せるので絞り込みを適用せず、選択を外すと元の絞り込みへ戻す。
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // タグの絞り込みの列を開いているか。
  // 画面の幅が変わって一覧の部品が入れ替わっても開閉を保つため、両方の幅の部品の親であるこの部品が持つ。
  const [isTagFilterOpen, setIsTagFilterOpen] = useState(false);

  const [isPanelOpen, setIsPanelOpen] = useState(true);

  const [sheetTargetHeightPx, setSheetTargetHeightPx] = useState(0);

  const [isHoveringLocus, setIsHoveringLocus] = useState(false);

  // 画面に何か所も現れる同じ代表点のうち、押した点から粒を飛ばすために持つ。
  const [pressedLongitude, setPressedLongitude] = useState<number | null>(null);

  const [highlightedSeriesId, setHighlightedSeriesId] = useState<string | null>(
    null,
  );

  const episodes = useEpisodes();
  const isDesktop = useIsDesktop();
  const initialViewState = isDesktop
    ? DESKTOP_INITIAL_VIEW_STATE
    : INITIAL_VIEW_STATE;
  const {
    selectedSeries,
    isCrossThemeOpen,
    isDetailCardOpen,
    changeDetailCardOpen,
    listSheet,
    detailSheetStage,
    changeDetailSheetStage,
    select,
    deselect,
    changeCrossThemeOpen,
  } = useMapSelection({
    seriesList,
    isDesktop,
    selectedSeriesId,
    setSelectedSeriesId,
  });
  const { isBasemapFailed, reportMapError } = useBasemapFailure();
  const overlap = useOverlapCandidates({ mapRef, seriesList });
  const hover = useHoverTooltip({ mapRef, seriesList });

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
  const selection = getSeriesSelection(seriesList, selectedSeries);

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
  const seriesOnMap = listSeriesOnMap({
    seriesList: taggedSeries,
    loci: taggedLoci,
    currentWindow: eraWindow,
    selection: isCrossThemeOpen ? null : selection,
  });

  // 芯と淡い円のレイヤと、描く事物が入れ替わるときの点が現れる・消える動きは、同じ事物と色を受け取る。
  const locusColors = getLocusColors({
    currentWindow: eraWindow,
    loci: lociOnMap,
    selection,
  });

  const { clusters, singleLocusColors, updateZoom } = useClusters({
    mapRef,
    loci: lociOnMap,
    locusColors,
    selectedSeriesId,
    initialZoom: initialViewState.zoom,
  });

  usePointPresence({
    mapRef,
    locusColors: singleLocusColors,
    selectedSeriesId,
  });

  usePointHighlight({
    mapRef,
    targets: getHighlightTargets({
      seriesId: highlightedSeriesId,
      loci: lociOnMap,
      singleLocusIds: new Set(singleLocusColors.map(({ id }) => id)),
      clusters,
    }),
  });

  /**
   * `seriesId` のシリーズを選択し、代表点を持つならその代表点を、ヘッダー・一覧パネル・詳細カード・シートに隠れない領域の中央へ移す。
   *
   * 地図のクリック・候補の一覧・シリーズの一覧・関連するシリーズ・ブラウザの戻るのどこから選んでも、この関数だけを呼ぶ。
   */
  function selectAndPan(
    seriesId: string,
    longitude: number | null = null,
  ): void {
    const selected = select(seriesId);
    const anchor = selected === null ? null : findAnchorLocus(loci, selected);

    setPressedLongitude(longitude);

    if (anchor === null) {
      return;
    }

    panToSelection(anchor.geometry.coordinates, longitude);
  }

  // 一覧の行と関連するシリーズの行は、選ぶと押した行が画面から消えるか一覧の先頭へ移るので、波が見える間だけ選択を待たせる。
  const { press: selectAfterPress } = useDelayedPress(selectAndPan);

  // 選択を解除すると、押した「選択を解除」のボタンも消えるので、波が見える間だけ待たせる。
  const { press: deselectAfterPress } = useDelayedPress<void>(deselect);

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

    selectAndPan(seriesIds[0], event.lngLat.lng);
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

  /** 横断テーマのモードに出入りし、入るときは、地図に重ねた候補の一覧とツールチップも閉じる。 */
  function changeModeAndCloseOverlays(isOpen: boolean): void {
    changeCrossThemeOpen(isOpen);

    if (isOpen) {
      overlap.close();
      hover.clear();
    }
  }

  /** 候補の一覧の行で選んだシリーズを選択し、候補の一覧を閉じる。 */
  function selectFromCandidates(seriesId: string): void {
    overlap.close();
    selectAndPan(seriesId, overlap.view?.longitude ?? null);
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
    selection,
  });

  // era スライダーはデスクトップの幅とスマホの幅で置く場所と見出しが違うので、どちらの幅でも同じ props だけをまとめる。
  const eraSliderValues: EraSliderValues = {
    eras,
    presentEnd,
    position: eraPosition,
    onPositionChange: moveEraPosition,
    lockedWindow: getLockedWindow(selectedSeries, eraWindow),
  };

  const highlight: SeriesHighlight = {
    seriesId: highlightedSeriesId,
    onChange: setHighlightedSeriesId,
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
        ...initialViewState,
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
      // `MapLibreMap` は地図を包む要素の `className` を受け取らないので、寸法と地の色は Tailwind のユーティリティでなく style で渡す。
      // 縦に長い画面では地図の南北の端の外側が見えるので、海の色で塗って地図の続きに見せる。
      style={{
        width: "100%",
        height: "100dvh",
        backgroundColor: BASEMAP_COLORS.water,
      }}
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
        <SiteHeader currentPage="map" />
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
          className="absolute inset-0 z-(--z-map-cover) bg-paper/60"
        />
      )}

      {/* スマホの幅では era スライダーの代わりに、ヘッダーの下の中央へ、地図と年表がモードの対象外だと知らせる文を置く。 */}
      {!isDesktop && isCrossThemeOpen && (
        <p
          data-cross-theme-notice
          className="absolute top-header left-1/2 z-(--z-panel) mt-7 -translate-x-1/2 rounded-full border border-frame bg-paper px-3 py-1 font-body text-[0.8125rem] whitespace-nowrap text-ink-muted shadow-control"
        >
          横断テーマ（地図・年表は対象外）
        </p>
      )}

      {isDesktop ? (
        <DesktopMapOverlays
          list={list}
          isPanelOpen={isPanelOpen}
          onPanelOpenChange={setIsPanelOpen}
          onCrossThemeOpenChange={changeModeAndCloseOverlays}
          eraSliderValues={eraSliderValues}
          viewPadding={viewPadding}
          detail={detail}
          highlight={highlight}
          isDetailCardOpen={isDetailCardOpen}
          onDetailCardOpenChange={changeDetailCardOpen}
          onSelect={selectAfterPress}
          onDeselect={() => deselectAfterPress()}
          onTagsClear={() => clearTagsAfterPress()}
        />
      ) : (
        <MobileMapSheet
          listStage={listSheet.stage}
          onListStageChange={listSheet.changeStage}
          detailStage={detailSheetStage}
          onDetailStageChange={changeDetailSheetStage}
          isEraSliderShown={listSheet.isEraSliderShown}
          onEraSliderShownChange={listSheet.changeEraSliderShown}
          onTargetHeightChange={setSheetTargetHeightPx}
          eraSliderValues={eraSliderValues}
          eraWindowLabel={formatTimeRange(eraWindow)}
          list={list}
          onCrossThemeOpenChange={changeModeAndCloseOverlays}
          detail={detail}
          highlight={highlight}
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
          clearance={{
            top: HEADER_HEIGHT_PX,
            left: viewPadding.left,
            right: viewPadding.right,
          }}
        />
      )}

      {/* 候補の一覧は、重なった代表点のそばに置き、重なりの段が `--z-map-floating` なので、シート・パネル・ヘッダーより奥に描く。 */}
      {overlap.view !== null && (
        <SeriesCandidateOverlay
          key={overlap.view.id}
          candidates={overlap.view.candidates}
          anchor={overlap.view.anchor}
          clearance={{
            top: HEADER_HEIGHT_PX,
            right: viewPadding.right,
            bottom: viewPadding.bottom,
            left: viewPadding.left,
          }}
          onSelect={selectFromCandidates}
          onClose={overlap.close}
        />
      )}
    </MapLibreMap>
  );
}
