"use client";

/**
 * 地図の画面を組み立てる。
 * ベースマップを画面いっぱいに描き、その上に重ねる部品を子に並べる。
 *
 * 画面の複数の部品が読む状態はこのコンポーネントが持ち、子へは props で渡す。
 */

import { type ReactNode, useEffect, useRef, useState } from "react";
import type {
  ErrorEvent as MapErrorEvent,
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import MapLibreMap from "react-map-gl/maplibre";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import EraSlider from "@/components/era-slider/EraSlider";
import EraSliderDeselectButton from "@/components/era-slider/EraSliderDeselectButton";
import EraSliderPositionLabel from "@/components/era-slider/EraSliderPositionLabel";
import EraSliderSelectionTitle from "@/components/era-slider/EraSliderSelectionTitle";
import BasemapErrorNotice from "@/components/map/BasemapErrorNotice";
import SelectionParticles from "@/components/map/SelectionParticles";
import SeriesLayers from "@/components/map/SeriesLayers";
import { useBasemapStyle } from "@/components/map/use-basemap-style";
import { useHoverTooltip } from "@/components/map/use-hover-tooltip";
import { useOverlapCandidates } from "@/components/map/use-overlap-candidates";
import { usePointMotion } from "@/components/map/use-point-motion";
import { usePointPresence } from "@/components/map/use-point-presence";
import { useSelectionChange } from "@/components/map/use-selection-change";
import { useDelayedPress } from "@/components/motion/use-delayed-press";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { useEpisodes } from "@/components/screen/use-episodes";
import { useIsDesktop } from "@/components/screen/use-is-desktop";
import { useUrlState } from "@/components/screen/use-url-state";
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
import SeriesDetailBody from "@/components/series-detail/SeriesDetailBody";
import SeriesDetailCard from "@/components/series-detail/SeriesDetailCard";
import SeriesDetailNavigation from "@/components/series-detail/SeriesDetailNavigation";
import SeriesPanel from "@/components/series-panel/SeriesPanel";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesTooltipOverlay from "@/components/series-tooltip/SeriesTooltipOverlay";
import SiteHeader from "@/components/site-header/SiteHeader";
import {
  EPISODES_KIND,
  type EpisodesState,
  episodesForSeries,
} from "@/lib/episodes";
import { ZOOMED_ERA_COUNT } from "@/lib/era/view";
import { eraWindowOf, lockedWindowOf } from "@/lib/era/window";
import { formatTimeRange } from "@/lib/format";
import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";
import { delayedEasingOf } from "@/lib/map/camera-easing";
import {
  INITIAL_VIEW_STATE,
  MAP_WORKER_URL,
  PUBLIC_MAP_MAX_ZOOM,
} from "@/lib/map/config";
import { contemporarySeriesOf } from "@/lib/map/contemporary-series";
import { locusColorsOf } from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import {
  findAnchorLocus,
  lociForSeries,
  type MapLocusCollection,
} from "@/lib/map/loci";
import { relatedSeriesOf } from "@/lib/map/related-series";
import { selectionPanelSectionsOf } from "@/lib/map/series-panel";
import { listHeightPx, SHEET_STAGE, type SheetStage } from "@/lib/map/sheet";
import { panelTagsOf, taggedSeriesOf } from "@/lib/map/tag-filter";
import { MOTION_TOKENS } from "@/lib/motion/tokens";
import type { EraList } from "@/lib/schema/era";
import type { Series, SeriesList } from "@/lib/schema/series";

/**
 * 地図を開いたときに、era スライダーが指す era の id。
 * 地図に出るシリーズが最も多く重なる区間を選ぶ。
 * 基準の理由は docs/adr/20260911-era-slider-state-and-display.md が持つ。
 */
const INITIAL_ERA_ID = "modern19";

/** 選んだシリーズの代表点へ、地図の中心を移すのにかける時間（ミリ秒）。 */
const PAN_DURATION_MS = 1200;

/**
 * 選んだシリーズの代表点へ地図を移し始めるまでの待ち時間（ミリ秒）。
 *
 * 選んだ点のアニメーションを止まった地図の上で見せてから移すので、そのアニメーションの時間と同じにする。
 */
const PAN_DELAY_MS = MOTION_TOKENS["duration-tap"];

/** 地図の中心を代表点へ移す動きの、`PAN_DELAY_MS` だけ待ってから進むイージング。 */
const PAN_EASING = delayedEasingOf(PAN_DELAY_MS, PAN_DURATION_MS);

/** 一覧パネルと詳細カードの開閉に合わせて地図の視野をずらすのにかける時間（ミリ秒）。 */
const PADDING_DURATION_MS = 300;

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

/**
 * `series` の代表点の事物の地名を返す。
 * 位置なしのシリーズには null を返す。
 */
function placeNameOf(loci: MapLocusCollection, series: Series): string | null {
  return findAnchorLocus(loci, series)?.properties.name ?? null;
}

/**
 * 最初に描く地図の中心を、`series` の代表点の経度と緯度で返す。
 * `series` が null か代表点を持たなければ空のオブジェクトを返し、`INITIAL_VIEW_STATE` の中心を使わせる。
 *
 * URL からシリーズを選んで開いたとき、一覧から選んだときと同じくその代表点を地図の中心に置くために使う。
 */
function initialCenterOf(
  loci: MapLocusCollection,
  series: Series | null,
): { longitude?: number; latitude?: number } {
  const anchor = series === null ? undefined : findAnchorLocus(loci, series);

  if (anchor === undefined) {
    return {};
  }

  const [longitude, latitude] = anchor.geometry.coordinates;

  return { longitude, latitude };
}

/**
 * `state` を `seriesId` に割り当てられたエピソードだけに絞り込んで返す。
 * `loading` と `error` はそのまま返す。
 *
 * 絞り込めるのは `loaded` になった後だけである。
 */
function episodesOf(state: EpisodesState, seriesId: string): EpisodesState {
  if (state.kind !== EPISODES_KIND.loaded) {
    return state;
  }

  return {
    kind: EPISODES_KIND.loaded,
    episodes: episodesForSeries(state.episodes, seriesId),
  };
}

/**
 * `eras` のうち id が `INITIAL_ERA_ID` の区間の、中央を指す era 空間の位置を返す。
 * `INITIAL_ERA_ID` の区間が `eras` に無ければ throw する。
 *
 * era 空間は `eras` の各区間を等幅に並べるので（`@/lib/era/scale` が正）、`index` 番目の区間の中央は `(index + 0.5) / eras.length` である。
 */
function initialEraPositionOf(eras: EraList): number {
  const index = eras.findIndex((era) => era.id === INITIAL_ERA_ID);

  if (index === -1) {
    throw new Error(`eras に id が ${INITIAL_ERA_ID} の区間が無い`);
  }

  return (index + 0.5) / eras.length;
}

/**
 * 最初に描くシートの段を返す。
 * URL から選択を読んで開いたとき（`selectedSeriesId` が null でない）は、一覧から選んだときと同じく詳細カードが見える `list` の段を返し、選択が無ければ `era` の段を返す。
 */
function initialSheetStageOf(selectedSeriesId: string | null): SheetStage {
  return selectedSeriesId === null ? SHEET_STAGE.era : SHEET_STAGE.list;
}

/** スマホの幅のシートが `list` の段にいるときだけ、era スライダーを閉じる操作（`close`）を返し、それ以外は null を返す。 */
function eraSliderCloseOf({
  isDesktop,
  sheetStage,
  close,
}: {
  isDesktop: boolean;
  sheetStage: SheetStage;
  close: () => void;
}): (() => void) | null {
  return !isDesktop && sheetStage === SHEET_STAGE.list ? close : null;
}

/** スマホの幅のシートで era スライダーを隠しているときだけ、スライダーを出し直す操作（`show`）を返し、出しているときは null を返す。 */
function eraSliderShowOf({
  isEraSliderShown,
  show,
}: {
  isEraSliderShown: boolean;
  show: () => void;
}): (() => void) | null {
  return isEraSliderShown ? null : show;
}

/**
 * 選択中の era スライダーの見出しの左に置く要素（`heading`）と、右の拡大のボタンの前に置く操作（`action`）を返す。
 * 選択が無ければどちらも null を返す。
 *
 * スマホの幅では同じシートの詳細が題名と期間と「一覧へ」を出すので、見出しは「歴史上の位置」だけにして操作を置かない。
 */
function eraSliderSelectionOf({
  selectedSeries,
  isDesktop,
  deselect,
}: {
  selectedSeries: Series | null;
  isDesktop: boolean;
  deselect: () => boolean;
}): { heading: ReactNode; action: ReactNode } {
  if (selectedSeries === null) {
    return { heading: null, action: null };
  }

  if (!isDesktop) {
    return { heading: <EraSliderPositionLabel />, action: null };
  }

  return {
    heading: <EraSliderSelectionTitle title={selectedSeries.title} />,
    action: <EraSliderDeselectButton onDeselect={deselect} />,
  };
}

/** 地図の視野の上・左・右・下の余白（px）。 */
type ViewPadding = { top: number; left: number; right: number; bottom: number };

/**
 * 地図の視野から、一覧パネルに隠れる左の幅・詳細カードに隠れる右の幅・ヘッダーに隠れる上の高さ・シートに隠れる下の高さを除く余白（px）を返す。
 * デスクトップの幅では左と右だけを、スマホの幅では上と下だけを 0 でなくする。
 */
function viewPaddingOf({
  isDesktop,
  isPanelOpen,
  isDetailCardOpen,
  sheetTargetHeight,
}: {
  isDesktop: boolean;
  isPanelOpen: boolean;
  isDetailCardOpen: boolean;
  sheetTargetHeight: number;
}): ViewPadding {
  if (!isDesktop) {
    return {
      top: HEADER_HEIGHT_PX,
      left: 0,
      right: 0,
      bottom: sheetTargetHeight,
    };
  }

  return {
    top: 0,
    left: isPanelOpen ? PANEL_RIGHT_EDGE_PX : 0,
    right: isDetailCardOpen ? DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX : 0,
    bottom: 0,
  };
}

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
      fallbackEraPosition: initialEraPositionOf(eras),
      onHistorySelect: select,
    });

  // 絞り込みに使うタグは、選択中のシリーズと別の state に持ち、どちらを変えてももう片方は変えない。
  // 絞り込みで選択中のシリーズが地図と一覧パネルから消えても選択は外さず詳細カードも開いたままなので、選択を移す操作は、移す先のシリーズが `selectedTags` のタグを持つかを確かめなくてよい。
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const episodes = useEpisodes();
  const [isPanelOpen, setIsPanelOpen] = useState(true);

  // デスクトップの幅の詳細カードを閉じても選択は外さないので、カードを開いているかを選択と別の state に持つ。
  // シリーズを選ぶたびに開き直す。
  const [isDetailCardOpen, setIsDetailCardOpen] = useState(true);
  const [sheetStage, setSheetStage] = useState(() =>
    initialSheetStageOf(selectedSeriesId),
  );
  const [isEraSliderShown, setIsEraSliderShown] = useState(true);
  const [sheetTargetHeight, setSheetTargetHeight] = useState(0);
  const isDesktop = useIsDesktop();
  const [isHoveringLocus, setIsHoveringLocus] = useState(false);
  const [isBasemapFailed, setIsBasemapFailed] = useState(false);
  const overlap = useOverlapCandidates({ mapRef, seriesList });
  const hover = useHoverTooltip({ mapRef, seriesList });

  // 「選択が無い」を null に統一する。
  // find の undefined をそのまま保持すると、同じ状態が null と undefined の 2 通りで表れる。
  const selectedSeries: Series | null =
    seriesList.find((series) => series.id === selectedSeriesId) ?? null;

  const isDetailCardShown = selectedSeries !== null && isDetailCardOpen;

  const viewPadding = viewPaddingOf({
    isDesktop,
    isPanelOpen,
    isDetailCardOpen: isDetailCardShown,
    sheetTargetHeight,
  });

  // 視野へ最後に渡した余白。
  // 選択の移動が余白を渡した後に、同じ余白だけの移動が重なって選択の移動を打ち切るのを避ける。
  const appliedPadding = useRef(viewPadding);

  /** 現在の幅・段・選択に合う余白が、最後に視野へ渡した余白と違えば、`duration` ミリ秒かけて視野へ渡す。 */
  function syncPadding(duration: number): void {
    if (
      viewPadding.top === appliedPadding.current.top &&
      viewPadding.left === appliedPadding.current.left &&
      viewPadding.right === appliedPadding.current.right &&
      viewPadding.bottom === appliedPadding.current.bottom
    ) {
      return;
    }

    appliedPadding.current = viewPadding;
    mapRef.current?.easeTo({
      padding: viewPadding,
      duration,
    });
  }

  // initialViewState は最初の描画にしか効かないので、一覧パネルと詳細カードの開閉・シートの段・幅の変化は easeTo で視野へ渡す。
  // biome-ignore lint/correctness/useExhaustiveDependencies: syncPadding は毎回作り直す関数で、余白を決める値を依存に並べる。
  useEffect(() => {
    syncPadding(PADDING_DURATION_MS);
  }, [
    viewPadding.top,
    viewPadding.left,
    viewPadding.right,
    viewPadding.bottom,
  ]);

  // 選択時のアニメーションは、この選択の変化（`change`）を受ける二か所で描く。
  // 点の芯と輪は地図のレイヤの paint を書き換える `usePointMotion`、飛び散る粒は地図に重ねた要素の `SelectionParticles`（下の JSX）が描く。
  // 地図のクリック・候補の一覧・シリーズの一覧のどこから選んでも、どちらもこの変化だけから始める。
  const change = useSelectionChange({ loci, selectedSeries });

  usePointMotion({ mapRef, change });

  const eraWindow = eraWindowOf({
    position: eraPosition,
    eras,
    presentEnd,
    selectedSeries,
  });
  const contemporarySeries = contemporarySeriesOf(seriesList, selectedSeries);

  const taggedSeries = taggedSeriesOf(seriesList, selectedTags);
  const taggedLoci = lociForSeries(loci, taggedSeries);
  const taggedSections = selectionPanelSectionsOf({
    seriesList: taggedSeries,
    loci: taggedLoci,
    currentWindow: eraWindow,
    selectedSeries,
    contemporarySeries,
  });

  // 芯と淡い円のレイヤと、描く事物が入れ替わるときの点が現れる・消える動きは、同じ事物と色を受け取る。
  const locusColors = locusColorsOf({
    currentWindow: eraWindow,
    loci: taggedLoci,
    selectedSeries,
    contemporarySeries,
  });

  usePointPresence({ mapRef, locusColors, selectedSeriesId });

  /**
   * `seriesId` のシリーズを選択し、代表点を持つならその代表点を、ヘッダー・一覧パネル・詳細カード・シートに隠れない領域の中央へ移す。
   * デスクトップの幅では閉じていた詳細カードも開き直して一覧パネルと詳細カードの間の中央へ移し、スマホの幅ではシートを `list` の段にして詳細カードを見せ、ヘッダーと `list` の段のシートの間の中央へ移す。
   *
   * 地図のクリック・候補の一覧・シリーズの一覧・関連するシリーズのどこから選んでも、この関数だけを呼ぶ。
   */
  function select(seriesId: string): void {
    setSelectedSeriesId(seriesId);
    setIsDetailCardOpen(true);

    if (!isDesktop) {
      setSheetStage(SHEET_STAGE.list);
    }

    const clicked = seriesList.find((series) => series.id === seriesId);
    const anchor =
      clicked === undefined ? undefined : findAnchorLocus(loci, clicked);

    if (anchor === undefined) {
      return;
    }

    // 詳細カードとスマホの幅の `list` の段のシートは選択の後の描画で開くので、開いた後の余白を移動と同時に渡す。
    const padding = viewPaddingOf({
      isDesktop,
      isPanelOpen,
      isDetailCardOpen: true,
      sheetTargetHeight: listHeightPx(window.innerHeight),
    });

    appliedPadding.current = padding;
    mapRef.current?.easeTo({
      center: anchor.geometry.coordinates,
      padding,
      duration: PAN_DELAY_MS + PAN_DURATION_MS,
      easing: PAN_EASING,
    });
  }
  // 一覧の行と関連するシリーズの行は、選ぶと押した行が画面から消えるか一覧の先頭へ移るので、波が見える間だけ選択を待たせる。
  const { press: selectAfterPress } = useDelayedPress(select);

  // 選択を解除すると、押した「選択を解除」と「一覧へ」のボタンも消えるので、波が見える間だけ待たせる。
  const { press: deselectAfterPress } = useDelayedPress<void>(() =>
    setSelectedSeriesId(null),
  );

  /**
   * 地図のクリックが当たった代表点が 1 シリーズなら、そのシリーズを選ぶ。
   * 2 シリーズ以上が重なっているか、どの代表点にも当たらなければ、選択を変えない。
   * 重なっていれば候補の一覧を出す。
   *
   * 選択中に地図の空きを押す操作は、同じ時代のほかの点を見るための移動やダブルクリックの拡大の一部なので、選択を外す操作にしない。
   */
  function selectFromMap(event: MapLayerMouseEvent): void {
    const seriesIds = overlap.openCandidatesAt(event);

    if (seriesIds.length !== 1) {
      return;
    }

    select(seriesIds[0]);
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

  /**
   * MapLibre が出した `event` の error を `console.error` に出力し、地図がスタイルを読めていなければ、ベースマップを表示できなかった知らせを出す。
   *
   * タイルは 1 枚ずつ失敗し、残りのタイルが描けている地図の上に知らせを出すと地図全体の失敗に読めるので、スタイルが届いた後の失敗では知らせを出さない。
   * `onError` を渡すと react-map-gl は error を `console.error` に出力しなくなるので、`scripts/smoke.ts` が失敗を検出できるように出力する。
   */
  function reportMapError(event: MapErrorEvent): void {
    console.error(event.error);

    // MapLibre の getStyle は、スタイルの JSON を読み終えるまで undefined を返す。
    if (event.target.getStyle() === undefined) {
      setIsBasemapFailed(true);
    }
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

  /** 候補の一覧の行で選んだシリーズを選択し、候補の一覧を閉じる。 */
  function selectFromCandidates(seriesId: string): void {
    overlap.close();
    select(seriesId);
  }

  if (mapStyle === null) {
    return null;
  }

  let sheetContent: ReactNode;

  if (selectedSeries === null) {
    sheetContent = (
      <div className="flex min-h-0 flex-1 flex-col pt-1 leading-[1.6]">
        <SeriesPanelBody
          sections={taggedSections}
          selectedSeriesId={selectedSeriesId}
          onSelect={selectAfterPress}
          tags={panelTagsOf(taggedSections, selectedTags)}
          selectedTags={selectedTags}
          onSelectedTagsChange={setSelectedTags}
        />
      </div>
    );
  } else {
    sheetContent = (
      <div className="flex min-h-0 flex-1 flex-col px-5 pt-1 pb-4 leading-[1.7]">
        <SeriesDetailBody
          series={selectedSeries}
          placeName={placeNameOf(loci, selectedSeries)}
          episodes={episodesOf(episodes, selectedSeries.id)}
          relatedSeries={relatedSeriesOf(seriesList, selectedSeries)}
          onSelect={selectAfterPress}
          navigation={
            <SeriesDetailNavigation
              onBackToList={() => deselectAfterPress()}
              onShowEraSlider={eraSliderShowOf({
                isEraSliderShown,
                show: () => setIsEraSliderShown(true),
              })}
              onCollapse={() => setSheetStage(SHEET_STAGE.era)}
            />
          }
          closeButton={null}
        />
      </div>
    );
  }

  const { heading: selectionHeading, action: selectionAction } =
    eraSliderSelectionOf({
      selectedSeries,
      isDesktop,
      deselect: () => deselectAfterPress(),
    });

  const eraSlider = (
    <EraSlider
      eras={eras}
      presentEnd={presentEnd}
      position={eraPosition}
      onPositionChange={moveEraPosition}
      zoomedEraCount={
        isDesktop ? ZOOMED_ERA_COUNT.desktop : ZOOMED_ERA_COUNT.mobile
      }
      lockedWindow={lockedWindowOf(selectedSeries, eraWindow)}
      selectionHeading={selectionHeading}
      selectionAction={selectionAction}
      onClose={eraSliderCloseOf({
        isDesktop,
        sheetStage,
        close: () => setIsEraSliderShown(false),
      })}
    />
  );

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
        ...initialCenterOf(loci, selectedSeries),
        padding: viewPadding,
      }}
      maxZoom={PUBLIC_MAP_MAX_ZOOM}
      workerUrl={MAP_WORKER_URL}
      // MapLibreMap は container の `className` を受け取らないので、寸法だけは Tailwind のユーティリティでなく style で渡す。
      style={{ width: "100%", height: "100dvh" }}
      interactiveLayerIds={[SERIES_UNDERLAY_LAYER.id]}
      onClick={selectFromMap}
      onMoveStart={closeOverlaysOnUserMove}
      onMove={updateOverlayAnchors}
      onMouseMove={hover.showTooltipAt}
      onLoad={() => syncPadding(0)}
      onError={reportMapError}
      // onMouseEnter と onMouseLeave は、interactiveLayerIds のレイヤの Locus に入った時と出た時にだけ呼ばれる。
      // cursor を undefined にすると、react-map-gl は canvas の style.cursor を空にし、MapLibre の既定の grab に戻す。
      cursor={isHoveringLocus ? "pointer" : undefined}
      onMouseEnter={() => setIsHoveringLocus(true)}
      onMouseLeave={leaveLocus}
    >
      <SeriesLayers
        loci={taggedLoci}
        currentWindow={eraWindow}
        selectedSeries={selectedSeries}
        locusColors={locusColors}
      />
      {/* ヘッダーは地図の上端の全幅に置く。デスクトップの幅の一覧パネルと詳細カードはヘッダーの下から並べる。 */}
      {/* パネルとカードの上端と最大の高さは、ヘッダーの高さのトークン `--spacing-header` を参照する。 */}
      <div className="absolute inset-x-0 top-0 z-20">
        <SiteHeader />
      </div>
      {isBasemapFailed && (
        <div
          className="absolute inset-0 z-10"
          style={{ backgroundColor: BASEMAP_COLORS.water }}
        >
          <div className="absolute inset-x-0 top-1/3 flex justify-center px-4">
            <BasemapErrorNotice onReload={() => window.location.reload()} />
          </div>
        </div>
      )}
      {isDesktop ? (
        <>
          {/* 一覧パネルはヘッダーの下の左に置き、高さを画面の下に重なる era スライダーの上端までに収める。 */}
          <div className="absolute top-header left-4 z-10 mt-4 flex max-h-[calc(100dvh-var(--spacing-header)-12rem)] max-w-[calc(100vw-2rem)] flex-col">
            <SeriesPanel
              sections={taggedSections}
              selectedSeriesId={selectedSeriesId}
              onSelect={selectAfterPress}
              tags={panelTagsOf(taggedSections, selectedTags)}
              selectedTags={selectedTags}
              onSelectedTagsChange={setSelectedTags}
              isOpen={isPanelOpen}
              onOpenChange={setIsPanelOpen}
            />
          </div>
          {/* 包みは左端を left-1/2 で画面の中央に置くので、幅を包みに書かないと、包みの幅は画面の幅の半分を上限に縮む。 */}
          <div className="absolute bottom-10 left-1/2 z-10 w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 rounded-box border border-rule bg-paper px-6 py-3 shadow-sm">
            {eraSlider}
          </div>
          {selectedSeries !== null && (
            // 2xl に満たない幅では、詳細カードの左端が下の中央の era スライダーと横に重なるので、一覧パネルと同じく era スライダーの上端より上で止める。
            <div className="absolute top-header right-4 z-10 mt-4 flex max-h-[calc(100dvh-var(--spacing-header)-12rem)] max-w-[calc(100vw-2rem)] flex-col items-end 2xl:max-h-[calc(100dvh-var(--spacing-header)-2rem)]">
              <SeriesDetailCard
                series={selectedSeries}
                placeName={placeNameOf(loci, selectedSeries)}
                episodes={episodesOf(episodes, selectedSeries.id)}
                relatedSeries={relatedSeriesOf(seriesList, selectedSeries)}
                onSelect={selectAfterPress}
                isOpen={isDetailCardOpen}
                onOpenChange={setIsDetailCardOpen}
              />
            </div>
          )}
        </>
      ) : (
        // era スライダーはシートの中に置く。
        <div className="absolute inset-x-0 bottom-0 z-10">
          <BottomSheet
            stage={sheetStage}
            onStageChange={setSheetStage}
            label={selectedSeries === null ? "シリーズ一覧" : "シリーズの詳細"}
            eraSlider={eraSlider}
            eraWindowLabel={formatTimeRange(eraWindow)}
            isEraSliderShown={isEraSliderShown}
            hasRestoreEraSliderButton={selectedSeries === null}
            onEraSliderShownChange={setIsEraSliderShown}
            onTargetHeightChange={setSheetTargetHeight}
          >
            {sheetContent}
          </BottomSheet>
        </div>
      )}
      {/* 選択時のアニメーションのうち、飛び散る粒を描く。点の芯と輪は `usePointMotion` が動かす。 */}
      <SelectionParticles change={change} />
      {/* ツールチップは代表点の上に置き、候補の一覧が開いている間は出さない。 */}
      {hover.view !== null && overlap.view === null && (
        <SeriesTooltipOverlay
          series={hover.view.series}
          anchor={hover.view.anchor}
        />
      )}
      {/* 候補の一覧は、重なった代表点の上に、どの幅でもシートの上へ重ねる。 */}
      {overlap.view !== null && (
        <SeriesCandidateOverlay
          candidates={overlap.view.candidates}
          anchor={overlap.view.anchor}
          onSelect={selectFromCandidates}
          onClose={overlap.close}
        />
      )}
    </MapLibreMap>
  );
}
