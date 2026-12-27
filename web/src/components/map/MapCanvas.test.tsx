/**
 * MapLibre 本体は jsdom で描画できないので、`react-map-gl/maplibre` をモックに差し替える。
 * 検証するのは props の受け渡しであって、地図の描画ではない。
 * ベースマップのスタイルの取得は、グローバルの `fetch` を差し替えて応答を決める。
 *
 * モックは children を描画しないので、子コンポーネントの有無は MapLibreMap が受け取った `children` とその子孫の要素で判定する。
 * モックは受け取った `ref` に `easeTo` と `panBy` を持つ地図を入れ、`panBy` も `easeTo` の呼び出しとして記録するので、カメラの移動と視野のずらしは `easeTo` の呼び出しで判定する。
 */

import { act, render } from "@testing-library/react";
import {
  Children,
  type ComponentProps,
  isValidElement,
  type JSXElementConstructor,
  type ReactElement,
  type ReactNode,
  type Ref,
} from "react";
import type {
  ErrorEvent as MapErrorEvent,
  MapLayerMouseEvent,
  MapProps,
  MapRef,
} from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SheetSwap from "@/components/bottom-sheet/SheetSwap";
import DesktopEraSlider from "@/components/era-slider/DesktopEraSlider";
import SheetEraSlider from "@/components/era-slider/SheetEraSlider";
import BasemapErrorCover from "@/components/map/basemap/BasemapErrorCover";
import BasemapErrorNotice from "@/components/map/basemap/BasemapErrorNotice";
import DesktopMapOverlays from "@/components/map/DesktopMapOverlays";
import SeriesLayers from "@/components/map/layers/SeriesLayers";
import MapCanvas from "@/components/map/MapCanvas";
import MobileMapSheet from "@/components/map/MobileMapSheet";
import SelectionParticles from "@/components/map/motion/SelectionParticles";
import { PRESS_WAIT_MS } from "@/components/motion/use-delayed-press";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { ERA_URL_DEBOUNCE_MS } from "@/components/screen/use-url-state";
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
import SeriesDetailCard from "@/components/series-detail/SeriesDetailCard";
import SeriesDetailSheetBody from "@/components/series-detail/SeriesDetailSheetBody";
import SeriesListModeSwitch from "@/components/series-panel/SeriesListModeSwitch";
import SeriesPanel from "@/components/series-panel/SeriesPanel";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesPanelTagFilterSection from "@/components/series-panel/SeriesPanelTagFilterSection";
import SeriesPanelTagFilterToggle from "@/components/series-panel/SeriesPanelTagFilterToggle";
import TagFilterClearButton from "@/components/series-panel/TagFilterClearButton";
import SeriesTooltipOverlay from "@/components/series-tooltip/SeriesTooltipOverlay";
import {
  resetTooltipDelay,
  TOOLTIP_SHOW_DELAY_MS,
  TOOLTIP_SKIP_WINDOW_MS,
} from "@/components/tooltip/use-tooltip-delay";
import { currentWindow } from "@/lib/era/window";
import { toBasemapColorStyle } from "@/lib/map/basemap-colors";
import { toJapaneseLabelStyle } from "@/lib/map/basemap-labels";
import {
  BASEMAP_STYLE_URL,
  INITIAL_VIEW_STATE,
  MAP_WORKER_URL,
} from "@/lib/map/config";
import { CLUSTER_UNDERLAY_LAYER } from "@/lib/map/layers/cluster";
import {
  getLocusColors,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
} from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import type { MapLocusCollection } from "@/lib/map/loci";
import { listPanelSeries, listSeriesOnMap } from "@/lib/map/series-panel";
import { getPanelTags } from "@/lib/map/tag-filter";
import { MOTION_TOKENS } from "@/lib/motion/tokens";
import type { EraList } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  type SeriesList,
  type SeriesTimeRange,
  TIME_RANGE_UNTIMED,
  type TimedSeries,
} from "@/lib/schema/series";

/** MapLibreMap のモックが受け取る props。 */
type MockMapProps = MapProps & { ref?: Ref<MapRef> };

/** MapLibreMap のモックが `ref` に入れる地図の `easeTo`。 */
const easeTo = vi.hoisted(() => vi.fn());

/**
 * MapLibreMap のモックが `ref` に入れる地図の `queryRenderedFeatures`。
 * タッチの押下が使う範囲の検索の結果を、テストが決める。
 */
const queryRenderedFeatures = vi.hoisted(() => vi.fn(() => []));

/**
 * MapLibreMap のモックが `ref` に入れる地図の `project`。
 * 座標をそのまま画面の位置（px）として返し、テストが経度・緯度の値で画面上の距離を決められるようにする。
 */
const project = vi.hoisted(() =>
  vi.fn((position: [number, number] | { lng: number; lat: number }) =>
    Array.isArray(position)
      ? { x: position[0], y: position[1] }
      : { x: position.lng, y: position.lat },
  ),
);

/**
 * `react-map-gl/maplibre` の既定の export と差し替えるモック関数。
 * 受け取った props を記録し、`ref` がオブジェクトなら `easeTo`・`project`・`queryRenderedFeatures` と、レイヤも source も持たない MapLibre の地図を返す `getMap` を持つ地図を入れて、null を返す。
 */
const map = vi.hoisted(() =>
  vi.fn<(props: MockMapProps) => null>((props) => {
    if (typeof props.ref === "object" && props.ref !== null) {
      props.ref.current = {
        easeTo,
        // 中心が (0, 0) で `project` が座標をそのまま返すので、動かす差分は移動先の経度と緯度に一致する。
        panBy: (offset: [number, number], options: object) =>
          easeTo({ center: offset, ...options }),
        project,
        queryRenderedFeatures,
        getCenter: () => ({ lng: 0, lat: 0 }),
        getMap: () => ({
          getLayer: () => undefined,
          getSource: () => undefined,
        }),
      } as unknown as MapRef;
    }

    return null;
  }),
);

vi.mock("react-map-gl/maplibre", () => ({ default: map }));

// fetchEpisodes の Promise を解決させない。
// 解決すると act の外で setEpisodes が走り、props の受け渡しだけを検証するテストが取得の完了待ちになる。
vi.mock("@/lib/episodes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/episodes")>()),
  fetchEpisodes: () => new Promise(() => {}),
  episodesForSeries: () => [],
}));

// MapCanvas は選択と era の位置を URL のクエリ文字列へ書き、jsdom の URL はテストをまたいで残る。
// 前のテストの選択を次のテストが URL から読まないように、テストごとにクエリ文字列を消す。
afterEach(() => {
  window.history.replaceState(null, "", "/");
});

/** スパルタの代表点の座標。 */
const SPARTA_COORDINATES: [number, number] = [22.43, 37.08];

/** スパルタの代表点 1 件だけを持つ、地図に渡す `Locus` の全件。 */
const LOCI: MapLocusCollection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: SPARTA_COORDINATES },
      properties: {
        id: "sparta-city",
        seriesId: "sparta",
        name: "スパルタ",
        timeStart: -900,
        timeEnd: -200,
      },
    },
  ],
};

const SPARTA: TimedSeries = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団"],
};

/** `SPARTA` の年代。 */
const SPARTA_TIME_RANGE: SeriesTimeRange = { start: -900, end: -200 };

/** 位置なしで時期を持たないシリーズ。 */
const OKANE: Series = {
  ...SPARTA,
  id: "okane-no-rekishi",
  title: "お金の歴史",
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "地域なし",
  season: 12,
  tags: ["経済", "概念史"],
};

const SERIES: SeriesList = [SPARTA, OKANE];

/** スパルタと同じ座標に代表点を持つシリーズ。 */
const ATHENS: TimedSeries = { ...SPARTA, id: "athens", title: "アテネ" };

/** 重なる代表点を持つシリーズを含む、シリーズの全件。 */
const OVERLAPPING_SERIES: SeriesList = [SPARTA, ATHENS, OKANE];

/**
 * 19 世紀の区間の中央が era 空間の `INITIAL_POSITION` に当たる時代区分。
 * 19 世紀は末尾の区間なので、`INITIAL_POSITION` は区間を足したときに合わせて直す。
 */
const ERAS: EraList = [
  { id: "prehistory", label: "先史", start: -10000, end: -800 },
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "medieval", label: "中世", start: 550, end: 1800 },
  { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
];

const INITIAL_POSITION = 0.875;

const PRESENT_END = 2026;

/** ベースマップのスタイルの取得が返す、国名のレイヤ 1 つだけを持つスタイル。 */
const BASEMAP_STYLE = {
  version: 8,
  sources: {},
  layers: [
    {
      id: "label_country_1",
      type: "symbol",
      source: "openmaptiles",
      layout: {
        "text-field": ["coalesce", ["get", "name_en"], ["get", "name"]],
      },
    },
  ],
};

/** グローバルの `fetch` を、`response` を返すモックに差し替える。 */
function stubFetch(response: Partial<Response>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(response as Response)),
  );
}

/** グローバルの `matchMedia` を、デスクトップの幅の条件に当たるかが `matches` のモックに差し替える。 */
function stubDesktop(matches: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );
}

/**
 * `eras` を時代区分に持つ MapCanvas を描画し、ベースマップのスタイルの取得が終わるまで待つ。
 * 取得が終わるまで MapCanvas は地図を描かないので、待たないと MapLibreMap のモックが呼ばれない。
 */
async function renderMapCanvas(
  eras: EraList = ERAS,
  seriesList: SeriesList = SERIES,
): Promise<void> {
  await act(async () => {
    render(
      <MapCanvas
        loci={LOCI}
        seriesList={seriesList}
        eras={eras}
        presentEnd={PRESENT_END}
      />,
    );
  });
}

/** 直近のレンダリングで MapLibreMap が受け取った props を返す。 */
function lastProps(): MockMapProps {
  const [props] = map.mock.calls[map.mock.calls.length - 1];

  return props;
}

/**
 * `MapCanvas` が地図の children に置く、フックを持たず子の部品を並べるだけの部品。
 * モックは children を描画しないので、`findElementOfType` はこの部品を関数として呼んで返した要素を辿る。
 */
const LAYOUT_COMPONENTS: ReadonlySet<unknown> = new Set([
  BasemapErrorCover,
  DesktopMapOverlays,
  MobileMapSheet,
]);

/**
 * `element` の子の要素を返す。
 * `element` が `LAYOUT_COMPONENTS` の部品なら、その部品を関数として呼んで返した要素を返す。
 */
function getChildren(
  element: ReactElement<{ children?: ReactNode }>,
): ReactNode {
  if (LAYOUT_COMPONENTS.has(element.type)) {
    const render = element.type as (props: object) => ReactNode;

    return render(element.props);
  }

  return element.props.children;
}

/**
 * `children` とその子孫の要素から、`matches` が true を返す要素を先に見つかった 1 つだけ返す。
 * 無ければ undefined を返す。
 */
function findElement(
  children: ReactNode,
  matches: (element: ReactElement<Record<string, unknown>>) => boolean,
): ReactElement | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      continue;
    }

    if (matches(child)) {
      return child;
    }

    const nested = findElement(getChildren(child), matches);

    if (nested !== undefined) {
      return nested;
    }
  }

  return undefined;
}

/**
 * `children` とその子孫の要素から、`type` の要素を先に見つかった 1 つだけ返す。
 * 無ければ undefined を返す。
 */
function findElementOfType(
  children: ReactNode,
  type: unknown,
): ReactElement | undefined {
  return findElement(children, (element) => element.type === type);
}

/** 地図の children とその子孫に、`data-*` の属性 `attribute` を持つ要素があるかを返す。 */
function hasChildWithData(attribute: string): boolean {
  return (
    findElement(
      lastProps().children,
      (element) => attribute in element.props,
    ) !== undefined
  );
}

/**
 * 地図の children とその子孫の要素から `type` の要素を 1 つ返す。
 * 無ければ undefined を返す。
 */
function childOfType(type: unknown): ReactElement | undefined {
  return findElementOfType(lastProps().children, type);
}

/**
 * 地図の children にある `type` の要素の props を返す。
 * `type` の要素が無ければ throw する。
 */
function getChildProps<P extends object>(type: JSXElementConstructor<P>): P {
  const child = childOfType(type);

  if (!isValidElement<P>(child)) {
    throw new Error(`地図の children に ${type.name} が無い`);
  }

  return child.props;
}

/**
 * MapLibre の error のイベントを作る。
 * MapCanvas が読むのは `error` と地図の `getStyle` だけなので、他の欄は埋めない。
 * `style` は `getStyle` が返す値で、スタイルを読み終える前の地図なら undefined を渡す。
 */
function mapErrorEvent(style: unknown): MapErrorEvent {
  return {
    error: new Error("ベースマップの取得に失敗した"),
    target: { getStyle: () => style },
  } as unknown as MapErrorEvent;
}

/** 地図の children にある EraSlider の props を返す。 */
function eraSliderProps(): ComponentProps<typeof DesktopEraSlider> {
  return getChildProps(DesktopEraSlider);
}

/** 地図の children にある SeriesPanel の props を返す。 */
function seriesPanelProps(): ComponentProps<typeof SeriesPanel> {
  return getChildProps(SeriesPanel);
}

/** 地図の children にある SeriesLayers の props を返す。 */
function seriesLayersProps(): ComponentProps<typeof SeriesLayers> {
  return getChildProps(SeriesLayers);
}

/**
 * 押した位置 (0, 0) にある `feature` 1 件だけを持つ、地図のマウスイベントを作る。
 * クリックにもホバーにも使う。
 * 地図のモックの `project` は座標をそのまま画面の位置にするので、`feature` の座標も (0, 0) にして、押した位置との距離を 0 にする。
 */
function mouseEventOver(
  properties: Record<string, string>,
): MapLayerMouseEvent {
  const feature = {
    properties,
    geometry: { type: "Point", coordinates: [0, 0] },
  };

  return {
    point: { x: 0, y: 0 },
    lngLat: { lng: 0, lat: 0 },
    features: [feature],
  } as unknown as MapLayerMouseEvent;
}

/** 単独の代表点 `seriesId` の上のマウスイベントを作る。 */
function mouseEventOnPoint(seriesId: string): MapLayerMouseEvent {
  return mouseEventOver({ seriesId });
}

/** `seriesIds` のシリーズをまとめた 1 つのクラスターの上のマウスイベントを作る。 */
function mouseEventOnCluster(...seriesIds: string[]): MapLayerMouseEvent {
  return mouseEventOver({ seriesIds: JSON.stringify(seriesIds) });
}

/** `Locus` が無い地点のマウスイベントを作る。 */
function mouseEventOnBlank(): MapLayerMouseEvent {
  return {
    point: { x: 0, y: 0 },
    lngLat: { lng: 0, lat: 0 },
    features: [],
  } as unknown as MapLayerMouseEvent;
}

describe("MapCanvas", () => {
  beforeEach(() => {
    map.mockClear();
    easeTo.mockClear();
    stubDesktop(true);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("OpenFreeMap から取得したスタイルを、地名を日本語に、色を公開画面の配色にしてから渡す", async () => {
    await renderMapCanvas();

    expect(fetch).toHaveBeenCalledWith(BASEMAP_STYLE_URL);
    expect(lastProps().mapStyle).toEqual(
      toBasemapColorStyle(toJapaneseLabelStyle(BASEMAP_STYLE)),
    );
  });

  it("スタイルの取得に失敗すると、書き換えないスタイルの URL を渡す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    stubFetch({ ok: false, status: 503, statusText: "Service Unavailable" });

    await renderMapCanvas();

    expect(lastProps().mapStyle).toBe(BASEMAP_STYLE_URL);
  });

  it("スタイルの取得が終わるまで地図を描かない", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );

    render(
      <MapCanvas
        loci={LOCI}
        seriesList={SERIES}
        eras={ERAS}
        presentEnd={PRESENT_END}
      />,
    );

    expect(map).not.toHaveBeenCalled();
  });

  it("デスクトップの幅で一覧パネルが開いていれば、初期の視野の左の padding に一覧パネルの右端までの幅を渡す", async () => {
    await renderMapCanvas();

    expect(lastProps().initialViewState).toEqual({
      ...INITIAL_VIEW_STATE,
      padding: { top: 0, bottom: 0, right: 0, left: PANEL_RIGHT_EDGE_PX },
    });
  });

  it("デスクトップの幅でなければ、初期の視野の左の padding を 0 に、上の padding をヘッダーの高さにする", async () => {
    stubDesktop(false);
    await renderMapCanvas();

    expect(lastProps().initialViewState).toEqual({
      ...INITIAL_VIEW_STATE,
      padding: { top: HEADER_HEIGHT_PX, bottom: 0, right: 0, left: 0 },
    });
  });

  it("一覧パネルを閉じても開き直しても、地図を動かさない", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onOpenChange(false));
    act(() => seriesPanelProps().onOpenChange(true));

    expect(easeTo).not.toHaveBeenCalled();
  });

  it("スタイルを読み終える前に地図が error を出すと、地図を表示できなかった知らせを地図の上に出す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderMapCanvas();

    expect(childOfType(BasemapErrorNotice)).toBeUndefined();

    act(() => lastProps().onError?.(mapErrorEvent(undefined)));

    expect(childOfType(BasemapErrorNotice)).toBeDefined();
  });

  it("スタイルを読み終えた後のタイルの error では、地図を表示できなかった知らせを出さない", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderMapCanvas();

    act(() => lastProps().onError?.(mapErrorEvent(BASEMAP_STYLE)));

    expect(childOfType(BasemapErrorNotice)).toBeUndefined();
  });

  it("地図が出した error を console.error に出力する", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    await renderMapCanvas();

    const event = mapErrorEvent(BASEMAP_STYLE);

    act(() => lastProps().onError?.(event));

    expect(consoleError).toHaveBeenCalledWith(event.error);
  });

  it("拡大の上限にズーム 10 を渡す", async () => {
    await renderMapCanvas();

    expect(lastProps().maxZoom).toBe(10);
  });

  it("worker の在り処を渡す", async () => {
    await renderMapCanvas();

    expect(lastProps().workerUrl).toBe(MAP_WORKER_URL);
  });

  it("シリーズのレイヤへ事物を渡して子に置く", async () => {
    await renderMapCanvas();

    expect(childOfType(SeriesLayers)).toMatchObject({ props: { loci: LOCI } });
  });

  it("attributionControl を無効にしない", async () => {
    await renderMapCanvas();

    expect(lastProps().attributionControl).not.toBe(false);
  });

  it("出典表記を、幅の狭い地図でもボタンに隠さず全文で出す", async () => {
    await renderMapCanvas();

    expect(lastProps().attributionControl).toEqual({ compact: false });
  });

  it("クリックを拾う相手を、代表点・選択中の代表点・クラスターの淡い円のレイヤに限る", async () => {
    await renderMapCanvas();

    expect(lastProps().interactiveLayerIds).toEqual([
      SERIES_UNDERLAY_LAYER.id,
      SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
      CLUSTER_UNDERLAY_LAYER.id,
    ]);
  });

  it("Locus に入ったときだけ cursor を pointer にする", async () => {
    await renderMapCanvas();

    expect(lastProps().cursor).not.toBe("pointer");

    act(() => lastProps().onMouseEnter?.(mouseEventOnPoint("sparta")));

    expect(lastProps().cursor).toBe("pointer");

    act(() => lastProps().onMouseLeave?.(mouseEventOnBlank()));

    expect(lastProps().cursor).not.toBe("pointer");
  });

  it("選択が無いうちは詳細カードを置かない", async () => {
    await renderMapCanvas();

    expect(childOfType(SeriesDetailCard)).toBeUndefined();
  });

  it("事物のクリックで、その seriesId のシリーズを詳細カードへ渡す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: SPARTA },
    });
  });

  it("選択中に事物の無い所をクリックしても、選択を外さず詳細カードを開いたままにする", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() => lastProps().onClick?.(mouseEventOnBlank()));

    expect(getChildProps(SeriesDetailCard).series).toBe(SPARTA);
    expect(seriesPanelProps().selectedSeriesId).toBe("sparta");
  });

  it("era スライダーは 19 世紀の区間の中央から始まる", async () => {
    await renderMapCanvas();

    expect(eraSliderProps()).toMatchObject({
      eras: ERAS,
      presentEnd: PRESENT_END,
      position: INITIAL_POSITION,
    });
  });

  it("スライダーの位置から求めたカレントウィンドウを、シリーズのレイヤへ渡す", async () => {
    await renderMapCanvas();

    expect(childOfType(SeriesLayers)).toMatchObject({
      props: {
        currentWindow: currentWindow({
          position: INITIAL_POSITION,
          eras: ERAS,
          presentEnd: PRESENT_END,
        }),
      },
    });
  });

  it("スライダーが動くと、シリーズのレイヤへ渡すカレントウィンドウが変わる", async () => {
    await renderMapCanvas();

    act(() => eraSliderProps().onPositionChange(0.9));

    expect(eraSliderProps().position).toBe(0.9);
    expect(childOfType(SeriesLayers)).toMatchObject({
      props: {
        currentWindow: currentWindow({
          position: 0.9,
          eras: ERAS,
          presentEnd: PRESENT_END,
        }),
      },
    });
  });

  it("時代区分に 19 世紀が無ければ throw する", async () => {
    // React は描画中の throw を console.error にも書くので、テストの出力に載せない。
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(renderMapCanvas(ERAS.slice(0, 3))).rejects.toThrow("modern19");
  });

  it("スライダーのカレントウィンドウの地図に出ているシリーズを、一覧パネルへ渡す", async () => {
    await renderMapCanvas();

    act(() => eraSliderProps().onPositionChange(0.9));

    expect(seriesPanelProps().seriesOnMap).toEqual(
      listPanelSeries({
        seriesList: SERIES,
        loci: LOCI,
        currentWindow: currentWindow({
          position: 0.9,
          eras: ERAS,
          presentEnd: PRESENT_END,
        }),
      }),
    );
  });

  it("選択が無いうちは、一覧パネルとシリーズのレイヤへ null を渡す", async () => {
    await renderMapCanvas();

    expect(seriesPanelProps().selectedSeriesId).toBeNull();
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("事物のクリックで選んだシリーズの id を、一覧パネルとシリーズのレイヤへ渡す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(seriesPanelProps().selectedSeriesId).toBe("sparta");
    expect(seriesLayersProps().selectedSeries?.id).toBe("sparta");
  });

  it("一覧パネルで選んだシリーズを、詳細カードへ渡し、シリーズのレイヤと一覧パネルへ同じ id で渡す", async () => {
    await renderMapCanvas();

    selectFromPanel("sparta");

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: SPARTA },
    });
    expect(seriesLayersProps().selectedSeries?.id).toBe("sparta");
    expect(seriesPanelProps().selectedSeriesId).toBe("sparta");
  });

  it("詳細カードを閉じると、カードを閉じた形にし、一覧パネルとシリーズのレイヤの選択は残る", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() =>
      getChildProps<ComponentProps<typeof SeriesDetailCard>>(
        SeriesDetailCard,
      ).onOpenChange(false),
    );

    expect(getChildProps(SeriesDetailCard).isOpen).toBe(false);
    expect(seriesPanelProps().selectedSeriesId).toBe("sparta");
    expect(seriesLayersProps().selectedSeries).toBe(SPARTA);
    expect(eraSliderProps().lockedWindow).toEqual(SPARTA_TIME_RANGE);
  });

  it("詳細カードを閉じた後に同じシリーズを一覧パネルで選ぶと、詳細カードを開き直す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() => getChildProps(SeriesDetailCard).onOpenChange(false));
    selectFromPanel("sparta");

    expect(getChildProps(SeriesDetailCard)).toMatchObject({
      series: SPARTA,
      isOpen: true,
    });
  });

  it("閉じた詳細カードの「詳細を開く」でカードを開き直しても、地図を動かさない", async () => {
    await renderMapCanvas();
    selectFromPanel("sparta");
    act(() => getChildProps(SeriesDetailCard).onOpenChange(false));
    easeTo.mockClear();

    act(() => getChildProps(SeriesDetailCard).onOpenChange(true));

    expect(getChildProps(SeriesDetailCard).isOpen).toBe(true);
    expect(easeTo).not.toHaveBeenCalled();
  });

  it("選んだシリーズと狭いタグを共有しないシリーズは、関連するシリーズとして詳細カードへ渡さない", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(
      getChildProps<ComponentProps<typeof SeriesDetailCard>>(SeriesDetailCard)
        .relatedSeries,
    ).toEqual([]);
  });

  it("詳細カードで関連する位置なしのシリーズを押すと、そのシリーズへ選択が移り、横断テーマを開いた一覧パネルとシリーズのレイヤも同じ id になる", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() =>
      getChildProps<ComponentProps<typeof SeriesDetailCard>>(
        SeriesDetailCard,
      ).onSelect("okane-no-rekishi"),
    );

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: OKANE },
    });
    expect(seriesPanelProps()).toMatchObject({
      isCrossThemeOpen: true,
      selectedSeriesId: "okane-no-rekishi",
    });
    expect(seriesLayersProps().selectedSeries?.id).toBe("okane-no-rekishi");
  });

  it("シリーズを選ぶと、シリーズのレイヤへ渡すカレントウィンドウを、そのシリーズの timeRange にする", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(seriesLayersProps().currentWindow).toEqual(SPARTA_TIME_RANGE);
  });

  it("シリーズを選ぶと、選択中のシリーズを先頭にしたシリーズを、そのシリーズの timeRange の窓で一覧パネルへ渡す", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    selectFromPanel("sparta");

    expect(seriesPanelProps().seriesOnMap).toEqual(
      listSeriesOnMap({
        seriesList: OVERLAPPING_SERIES,
        loci: LOCI,
        currentWindow: SPARTA_TIME_RANGE,
        selection: { series: SPARTA, contemporarySeries: [ATHENS] },
      }),
    );
  });

  it("シリーズを選ぶと、era スライダーにそのシリーズの timeRange を固定して描かせ、選択を外すと固定を解く", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(eraSliderProps().lockedWindow).toEqual(SPARTA_TIME_RANGE);

    deselectFromEraSlider();

    expect(eraSliderProps().lockedWindow).toBeNull();
  });

  it("シリーズを選ぶと era スライダーへ選択中のシリーズを渡し、「選択を解除」で選択が外れる", async () => {
    await renderMapCanvas();

    expect(eraSliderProps().selectedSeries).toBeNull();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(eraSliderProps().selectedSeries).toBe(SPARTA);

    deselectFromEraSlider();

    expect(seriesPanelProps().selectedSeriesId).toBeNull();
    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(childOfType(SeriesDetailCard)).toBeUndefined();
    expect(eraSliderProps().selectedSeries).toBeNull();
  });

  it("シリーズを選んでいる間は、era スライダーを動かしても位置とカレントウィンドウを変えない", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() => eraSliderProps().onPositionChange(0.9));

    expect(eraSliderProps().position).toBe(INITIAL_POSITION);
    expect(seriesLayersProps().currentWindow).toEqual(SPARTA_TIME_RANGE);
  });

  it("選択を外すと、選択の前のスライダーの位置から求めたカレントウィンドウへ戻す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    deselectFromEraSlider();

    expect(seriesLayersProps().currentWindow).toEqual(
      currentWindow({
        position: INITIAL_POSITION,
        eras: ERAS,
        presentEnd: PRESENT_END,
      }),
    );
  });

  it("シリーズを選ぶと、そのシリーズと年が重なるシリーズの事物と色を、シリーズのレイヤへ渡す", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    selectFromPanel("sparta");

    const { currentWindow, loci } = seriesLayersProps();

    expect(seriesLayersProps().locusColors).toEqual(
      getLocusColors({
        currentWindow,
        loci,
        selection: { series: SPARTA, contemporarySeries: [ATHENS] },
      }),
    );
  });

  it("選択が無いうちは、カレントウィンドウと重なるすべての事物と色を、シリーズのレイヤへ渡す", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    const { currentWindow, loci } = seriesLayersProps();

    expect(seriesLayersProps().locusColors).toEqual(
      getLocusColors({
        currentWindow,
        loci,
        selection: null,
      }),
    );
  });

  it("一覧パネルで代表点を持つシリーズを選ぶと、代表点を一覧パネルと詳細カードの間の領域の中央へ移す", async () => {
    await renderMapCanvas();

    selectFromPanel("sparta");

    expect(easeTo).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        center: SPARTA_COORDINATES,
        padding: {
          top: 0,
          bottom: 0,
          left: PANEL_RIGHT_EDGE_PX,
          right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
        },
      }),
    );
  });

  it("一覧パネルを閉じてシリーズを選ぶと、代表点を詳細カードより左の領域の中央へ移す", async () => {
    await renderMapCanvas();
    act(() => seriesPanelProps().onOpenChange(false));
    easeTo.mockClear();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(easeTo).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        center: SPARTA_COORDINATES,
        padding: expect.objectContaining({
          left: 0,
          right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
        }),
      }),
    );
  });

  it("詳細カードを閉じても、地図を動かさない", async () => {
    await renderMapCanvas();
    selectFromPanel("sparta");
    easeTo.mockClear();

    act(() => getChildProps(SeriesDetailCard).onOpenChange(false));

    expect(easeTo).not.toHaveBeenCalled();
  });

  it("選んだ点の芯の動きの時間だけ待ってから、代表点へ地図を移し始める", async () => {
    await renderMapCanvas();

    selectFromPanel("sparta");

    const [options] = easeTo.mock.calls[0];
    const delayPart = MOTION_TOKENS["duration-tap"] / options.duration;

    expect(options.easing(delayPart)).toBe(0);
    expect(options.easing(1)).toBeCloseTo(1);
  });

  it("一覧パネルで位置なしのシリーズを選んでも、地図の中心を移さない", async () => {
    await renderMapCanvas();

    selectFromPanel("okane-no-rekishi");

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: OKANE },
    });
    expect(easeTo).not.toHaveBeenCalledWith(
      expect.objectContaining({ center: expect.anything() }),
    );
  });

  it("事物のクリックで選んでも、一覧パネルで選んだときと同じくその代表点へ地図の中心を移す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(easeTo).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ center: SPARTA_COORDINATES }),
    );
  });

  it("絞り込んでいなければ、一覧パネルのシリーズから数えたタグを一覧パネルへ渡し、位置なしのシリーズのタグ「概念史」を並べない", async () => {
    await renderMapCanvas();

    expect(seriesPanelProps().tags).toEqual(
      getPanelTags(
        listPanelSeries({
          seriesList: SERIES,
          loci: LOCI,
          currentWindow: currentWindow({
            position: INITIAL_POSITION,
            eras: ERAS,
            presentEnd: PRESENT_END,
          }),
        }),
        [],
      ),
    );
    expect(seriesPanelProps().tags.map(({ tag }) => tag)).not.toContain(
      "概念史",
    );
  });

  it("一覧パネルでタグを選ぶと、シリーズのレイヤへ渡す事物と一覧パネルのシリーズが、そのタグを持つシリーズに絞られる", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onSelectedTagsChange(["経済"]));

    expect(seriesPanelProps().selectedTags).toEqual(["経済"]);
    expect(seriesLayersProps().loci.features).toEqual([]);
    expect(seriesPanelProps().seriesOnMap).toEqual([]);
  });

  it("絞り込んだまま一覧パネルを閉じている間だけ、地図の上に解除のボタンを出し、押すと絞り込みを外す", async () => {
    await renderMapCanvas();

    const isClearShown = () => getChildProps(TagFilterClearButton).isShown;

    act(() => seriesPanelProps().onOpenChange(false));
    expect(isClearShown()).toBe(false);

    act(() => seriesPanelProps().onSelectedTagsChange(["集団"]));
    expect(isClearShown()).toBe(true);

    act(() => seriesPanelProps().onOpenChange(true));
    expect(isClearShown()).toBe(false);

    act(() => seriesPanelProps().onOpenChange(false));
    vi.useFakeTimers();
    act(() => {
      getChildProps(TagFilterClearButton).onClear();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    expect(isClearShown()).toBe(false);
    expect(seriesPanelProps().selectedTags).toEqual([]);
  });

  it("一覧パネルでタグを 2 つ選ぶと、両方を持つシリーズだけに絞られる", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onSelectedTagsChange(["経済", "集団"]));

    expect(seriesLayersProps().loci.features).toEqual([]);
    expect(seriesPanelProps().seriesOnMap).toEqual([]);
  });

  it("タグを選ぶと、一覧パネルへ渡すタグが、選んだタグと一緒に持たれているタグだけになる", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onSelectedTagsChange(["集団"]));

    expect(seriesPanelProps().tags.map(({ tag }) => tag)).toEqual(["集団"]);
  });

  it("絞り込みを解除すると、シリーズのレイヤへ渡す事物と一覧パネルのシリーズが絞る前に戻る", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onSelectedTagsChange(["経済"]));
    act(() => seriesPanelProps().onSelectedTagsChange([]));

    expect(seriesPanelProps().selectedTags).toEqual([]);
    expect(seriesLayersProps().loci).toEqual(LOCI);
    expect(seriesPanelProps().seriesOnMap).toEqual(
      listPanelSeries({
        seriesList: SERIES,
        loci: LOCI,
        currentWindow: currentWindow({
          position: INITIAL_POSITION,
          eras: ERAS,
          presentEnd: PRESENT_END,
        }),
      }),
    );
  });

  it("選択中は絞り込みを効かせず、選択を外すと元の絞り込みへ戻す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    const unfilteredLoci = seriesLayersProps().loci;
    const unfilteredSeries = seriesPanelProps().seriesOnMap;
    deselectFromEraSlider();

    act(() => seriesPanelProps().onSelectedTagsChange(["経済"]));
    expect(seriesLayersProps().loci.features).toEqual([]);

    selectFromPanel("sparta");
    expect(seriesLayersProps().loci).toEqual(unfilteredLoci);
    expect(seriesPanelProps().seriesOnMap).toEqual(unfilteredSeries);

    deselectFromEraSlider();
    expect(seriesPanelProps().selectedTags).toEqual(["経済"]);
    expect(seriesLayersProps().loci.features).toEqual([]);
  });

  it("絞り込んだまま一覧パネルを閉じていても、選択中は解除のボタンを出さない", async () => {
    await renderMapCanvas();

    act(() => seriesPanelProps().onSelectedTagsChange(["集団"]));
    act(() => seriesPanelProps().onOpenChange(false));
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(getChildProps(TagFilterClearButton).isShown).toBe(false);
  });
});

/** 地図の children にある、一覧のシートの BottomSheet の props を返す。 */
function bottomSheetProps(): ComponentProps<typeof BottomSheet> {
  return getChildProps(BottomSheet);
}

/**
 * 地図の children にある、`testId` の BottomSheet を囲む SheetSwap の props を返す。
 * 一度も描いていないシートを探すと throw する。
 */
function sheetSwapProps(testId: string): ComponentProps<typeof SheetSwap> {
  const swap = findElement(
    lastProps().children,
    (element) =>
      element.type === SheetSwap &&
      isValidElement<{ testId?: string }>(element.props.children) &&
      element.props.children.props.testId === testId,
  );

  if (!isValidElement<ComponentProps<typeof SheetSwap>>(swap)) {
    throw new Error(`${testId} のシートが無い`);
  }

  return swap.props;
}

/**
 * 地図の children にある、詳細のシートの BottomSheet の props を返す。
 * 選択が無く詳細のシートを描いていなければ throw する。
 */
function detailSheetProps(): ComponentProps<typeof BottomSheet> {
  const sheet = sheetSwapProps("detail-sheet").children;

  if (!isValidElement<ComponentProps<typeof BottomSheet>>(sheet)) {
    throw new Error("詳細のシートが無い");
  }

  return sheet.props;
}

/** 選択が無く、地図の children に詳細のシートを描いていなければ true を返す。 */
function hasNoDetailSheet(): boolean {
  return (
    findElement(
      lastProps().children,
      (element) => element.props.testId === "detail-sheet",
    ) === undefined
  );
}

describe("MapCanvas（スマホの幅）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(false);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("一覧と詳細カードを 1 枚のシートに置き、一覧パネルと詳細カードの枠を置かない", async () => {
    await renderMapCanvas();

    expect(childOfType(BottomSheet)).toBeDefined();
    expect(childOfType(SeriesPanel)).toBeUndefined();
    expect(childOfType(SeriesDetailCard)).toBeUndefined();
  });

  it("シートは初期で peek の段にして、一覧の見出しを出す", async () => {
    await renderMapCanvas();

    expect(bottomSheetProps()).toMatchObject({
      stage: "peek",
      label: "シリーズ一覧",
    });
  });

  it("スマホの幅では、era スライダーをシートへ渡し、初期で出す設定にする", async () => {
    await renderMapCanvas();

    expect(bottomSheetProps().eraSlider?.isShown).toBe(true);
    expect(
      propsOfElement(bottomSheetProps().eraSlider?.slider, SheetEraSlider).eras,
    ).toBe(ERAS);
  });

  it("スマホの幅では、expanded の段へ広げるたびに era スライダーを隠した状態から始め、half の段の出し入れとは分ける", async () => {
    await renderMapCanvas();

    act(() => bottomSheetProps().onStageChange("expanded"));
    expect(bottomSheetProps().eraSlider?.isShown).toBe(false);

    act(() => bottomSheetProps().eraSlider?.onShownChange(true));
    expect(bottomSheetProps().eraSlider?.isShown).toBe(true);

    act(() => bottomSheetProps().onStageChange("half"));
    act(() => bottomSheetProps().eraSlider?.onShownChange(false));
    act(() => bottomSheetProps().onStageChange("expanded"));
    expect(bottomSheetProps().eraSlider?.isShown).toBe(false);

    act(() => bottomSheetProps().eraSlider?.onShownChange(true));
    act(() => bottomSheetProps().onStageChange("half"));
    expect(bottomSheetProps().eraSlider?.isShown).toBe(false);
  });

  it("地図の点を押すと、一覧のシートを隠し、詳細の中身を入れた詳細のシートを half の段で出す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(detailSheetProps().stage).toBe("half");
    expect(sheetSwapProps("detail-sheet").isShown).toBe(true);
    expect(sheetSwapProps("bottom-sheet").isShown).toBe(false);
    expect(
      findElementOfType(detailSheetProps().children, SeriesDetailSheetBody),
    ).toBeDefined();
    expect(
      findElementOfType(detailSheetProps().children, SeriesPanelBody),
    ).toBeUndefined();
  });

  it("詳細のシートは collapsed の段を持たず、peek の段より下へ移らない", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(detailSheetProps().stages).not.toContain("collapsed");
    expect(detailSheetProps().stages[0]).toBe("peek");
  });

  it("一覧でシリーズを押すと、押した行の波が見える間は、シートの段を変えない", async () => {
    await renderMapCanvas();
    const stage = bottomSheetProps().stage;

    vi.useFakeTimers();
    act(() => getChildProps(SeriesPanelBody).onSelect("sparta"));
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS - 1));
    vi.useRealTimers();

    expect(bottomSheetProps().stage).toBe(stage);
  });

  /** 一覧のシートの、低い段に出す漏斗のボタンを押す。 */
  function pressTagButton(): void {
    act(() =>
      propsOfElement(
        bottomSheetProps().lowStageAction,
        SeriesPanelTagFilterToggle,
      ).onOpenChange(true),
    );
  }

  /** 一覧のシートの、タグの絞り込みの区画の props を返す。 */
  function tagFilterSectionProps(): ComponentProps<
    typeof SeriesPanelTagFilterSection
  > {
    return propsOfElement(
      bottomSheetProps().tagFilter,
      SeriesPanelTagFilterSection,
    );
  }

  /** 一覧のシートのタグの列で、絞り込みのタグを `tags` に変える。 */
  function changeSheetTags(tags: string[]): void {
    act(() => tagFilterSectionProps().onSelectedTagsChange(tags));
  }

  it("タグの列は閉じた状態から始まり、peek の段の漏斗のボタンを押すと、シートを half の段へ広げて列を開く", async () => {
    await renderMapCanvas();
    expect(tagFilterSectionProps().isTagFilterOpen).toBe(false);

    pressTagButton();
    expect(bottomSheetProps().stage).toBe("half");
    expect(tagFilterSectionProps().isTagFilterOpen).toBe(true);
  });

  it.each(["half", "expanded"] as const)(
    "%s の段でタグの列を開閉しても、シートの段を変えない",
    async (stage) => {
      await renderMapCanvas();
      act(() => bottomSheetProps().onStageChange(stage));

      for (const isOpen of [true, false]) {
        act(() => tagFilterSectionProps().onTagFilterOpenChange(isOpen));

        expect(tagFilterSectionProps().isTagFilterOpen).toBe(isOpen);
        expect(bottomSheetProps().stage).toBe(stage);
      }
    },
  );

  it("絞り込んだままシートを collapsed の段にしている間だけ、地図の上に解除のボタンを出し、選択中は出さない", async () => {
    await renderMapCanvas();

    const isClearShown = () => getChildProps(TagFilterClearButton).isShown;

    act(() => bottomSheetProps().onStageChange("collapsed"));
    expect(isClearShown()).toBe(false);

    changeSheetTags(["集団"]);
    expect(isClearShown()).toBe(true);

    for (const stage of ["peek", "half", "expanded"] as const) {
      act(() => bottomSheetProps().onStageChange(stage));
      expect(isClearShown(), stage).toBe(false);
    }

    act(() => bottomSheetProps().onStageChange("collapsed"));
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    expect(isClearShown()).toBe(false);
  });

  it("シートの era スライダーへ、選択中かを渡す", async () => {
    await renderMapCanvas();

    expect(
      propsOfElement(bottomSheetProps().eraSlider?.slider, SheetEraSlider)
        .isSelected,
    ).toBe(false);

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(
      propsOfElement(bottomSheetProps().eraSlider?.slider, SheetEraSlider)
        .isSelected,
    ).toBe(true);
  });

  it("詳細の × を押すと、選択が外れて一覧の中身へ戻る", async () => {
    await renderMapCanvas();
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    vi.useFakeTimers();
    act(() => {
      getChildProps(SeriesDetailSheetBody).onDeselect();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    vi.useRealTimers();

    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(hasNoDetailSheet()).toBe(true);
    expect(sheetSwapProps("bottom-sheet").isShown).toBe(true);
    expect(
      findElementOfType(bottomSheetProps().children, SeriesPanelBody),
    ).toBeDefined();
  });

  it("詳細の × を押しても、押したボタンの波が見える間は選択を外さない", async () => {
    await renderMapCanvas();
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    vi.useFakeTimers();
    act(() => {
      getChildProps(SeriesDetailSheetBody).onDeselect();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS - 1));
    vi.useRealTimers();

    expect(seriesLayersProps().selectedSeries).toBe(SPARTA);
  });

  it("一覧でシリーズを選ぶと、詳細のシートを half の段で出し、一覧のシートの段は変えない", async () => {
    await renderMapCanvas();

    selectFromSheetList("sparta");

    expect(detailSheetProps().stage).toBe("half");
    expect(bottomSheetProps().stage).toBe("peek");
  });
});

/**
 * 部品が props で受け取った要素（`element`）が `type` の要素なら、その props を返す。
 * `type` の要素でなければ throw する。
 */
function propsOfElement<P extends object>(
  element: ReactNode,
  type: JSXElementConstructor<P>,
): P {
  if (!isValidElement<P>(element) || element.type !== type) {
    throw new Error(`受け取った要素が ${type.name} でない`);
  }

  return element.props;
}

/**
 * era スライダーの「選択を解除」を押し、選択を外すのを待たせる時間を進める。
 * 選択の待ちは、押したボタンの波を見せるためにある。
 */
function deselectFromEraSlider(): void {
  vi.useFakeTimers();
  act(() => {
    eraSliderProps().onDeselect();
  });
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

/**
 * デスクトップの一覧パネルで `seriesId` のシリーズを押し、選択を待たせる時間を進める。
 * 選択の待ちは、押した行の波を見せるためにある。
 */
function selectFromPanel(seriesId: string): void {
  vi.useFakeTimers();
  act(() => seriesPanelProps().onSelect(seriesId));
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

/**
 * シートの一覧で `seriesId` のシリーズを押し、選択を待たせる時間を進める。
 * 選択の待ちは、押した行の波を見せるためにある。
 */
function selectFromSheetList(seriesId: string): void {
  vi.useFakeTimers();
  act(() => getChildProps(SeriesPanelBody).onSelect(seriesId));
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

/**
 * シートが `half` の段の高さを報告したことにする。
 * 地図の部品のモックはシートを描かないので、シートが段の変更ごとに渡す高さを、ここで渡す。
 */
function reportHalfHeight(): void {
  act(() => bottomSheetProps().onTargetHeightChange(400));

  // 高さを報告した余白の同期は、選択の移動の検査の対象でないので、呼び出しの記録から外す。
  easeTo.mockClear();
}

describe("MapCanvas（スマホの幅の選択と段）", () => {
  beforeEach(() => {
    map.mockClear();
    easeTo.mockClear();
    stubDesktop(false);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
    vi.stubGlobal("innerHeight", 800);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("expanded の段の一覧からシリーズを選ぶと、詳細のシートは half の段で開き、詳細を閉じると一覧のシートが expanded の段で戻る", async () => {
    await renderMapCanvas();

    act(() => bottomSheetProps().onStageChange("expanded"));
    selectFromSheetList("sparta");

    expect(detailSheetProps().stage).toBe("half");

    act(() => detailSheetProps().onStageChange("expanded"));
    vi.useFakeTimers();
    act(() => {
      getChildProps(SeriesDetailSheetBody).onDeselect();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    vi.useRealTimers();

    expect(sheetSwapProps("bottom-sheet").isShown).toBe(true);
    expect(bottomSheetProps().stage).toBe("expanded");
  });

  it("詳細のシートを動かした後に別のシリーズを選ぶと、詳細のシートを half の段で開き直す", async () => {
    await renderMapCanvas();

    selectFromSheetList("sparta");
    act(() => detailSheetProps().onStageChange("peek"));
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(detailSheetProps().stage).toBe("half");
  });

  it("一覧でシリーズを選ぶと、代表点をヘッダーと half の段のシートの間の領域の中央へ移す", async () => {
    await renderMapCanvas();
    reportHalfHeight();

    selectFromSheetList("sparta");

    expect(easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({
        center: SPARTA_COORDINATES,
        padding: expect.objectContaining({
          top: HEADER_HEIGHT_PX,
          bottom: 400,
        }),
      }),
    );
  });

  it("地図の点を押すと、代表点を half の段のシートに隠れない領域の中央へ移す", async () => {
    await renderMapCanvas();
    reportHalfHeight();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(easeTo).toHaveBeenLastCalledWith(
      expect.objectContaining({
        center: SPARTA_COORDINATES,
        padding: expect.objectContaining({ bottom: 400 }),
      }),
    );
  });

  it("選択で half の段へ移った後に、余白だけの移動で選択の移動を打ち切らない", async () => {
    await renderMapCanvas();
    reportHalfHeight();

    selectFromSheetList("sparta");

    expect(easeTo).toHaveBeenCalledTimes(1);
  });
});

describe("MapCanvas（スマホの幅の余白の追随）", () => {
  beforeEach(() => {
    map.mockClear();
    easeTo.mockClear();
    stubDesktop(false);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("シートの目標の高さが変わっても、地図を動かさない", async () => {
    await renderMapCanvas();

    act(() => bottomSheetProps().onTargetHeightChange(300));
    act(() => bottomSheetProps().onTargetHeightChange(250));

    expect(easeTo).not.toHaveBeenCalled();
  });
});

describe("MapCanvas（重なった代表点の選び分け）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(true);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("同じ座標の事物を押すと、候補の一覧に 2 シリーズが並び、選択はまだ変わらない", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    expect(
      getChildProps(SeriesCandidateOverlay).candidates.map(({ id }) => id),
    ).toEqual(["sparta", "athens"]);
    expect(childOfType(SeriesDetailCard)).toBeUndefined();
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("デスクトップの幅で候補の一覧を出すとき、上をヘッダーの高さだけ、下を 0 だけ空ける", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    const props = getChildProps(SeriesCandidateOverlay);

    expect(props.clearance.top).toBe(HEADER_HEIGHT_PX);
    expect(props.clearance.bottom).toBe(0);
  });

  it("スマホの幅で候補の一覧を出すとき、下をシートの目標の高さだけ空ける", async () => {
    stubDesktop(false);
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    act(() => getChildProps(BottomSheet).onTargetHeightChange(300));
    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    expect(getChildProps(SeriesCandidateOverlay).clearance.bottom).toBe(300);
  });

  it.each(["sparta", "athens"])(
    "候補の一覧で %s の行を押すと、そのシリーズを選択して詳細カードを出し、候補の一覧を閉じる",
    async (seriesId) => {
      await renderMapCanvas(ERAS, OVERLAPPING_SERIES);
      act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

      act(() => getChildProps(SeriesCandidateOverlay).onSelect(seriesId));

      expect(childOfType(SeriesCandidateOverlay)).toBeUndefined();
      expect(getChildProps(SeriesDetailCard).series.id).toBe(seriesId);
    },
  );

  it("重ならない点を押すと、候補の一覧を出さずにそのまま選択する", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(childOfType(SeriesCandidateOverlay)).toBeUndefined();
    expect(getChildProps(SeriesDetailCard).series.id).toBe("sparta");
  });

  it("候補が 0 件のクリックで、候補の一覧を閉じ、選択は変えない", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);
    act(() => lastProps().onClick?.(mouseEventOnPoint("okane-no-rekishi")));
    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    act(() => lastProps().onClick?.(mouseEventOnBlank()));

    expect(childOfType(SeriesCandidateOverlay)).toBeUndefined();
    expect(getChildProps(SeriesDetailCard).series).toBe(OKANE);
  });
});

describe("MapCanvas（スマホの幅の重なった代表点の選び分け）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(false);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("同じ座標の事物を押すと、シートの段を変えず、地図の上の候補の一覧に 2 シリーズを並べる", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);
    const stage = bottomSheetProps().stage;

    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    expect(bottomSheetProps().stage).toBe(stage);
    expect(
      getChildProps(SeriesCandidateOverlay).candidates.map(({ id }) => id),
    ).toEqual(["sparta", "athens"]);
  });

  it("候補の一覧の行を押すと、そのシリーズの詳細カードの中身をシートに置く", async () => {
    await renderMapCanvas(ERAS, OVERLAPPING_SERIES);
    act(() => lastProps().onClick?.(mouseEventOnCluster("sparta", "athens")));

    act(() => getChildProps(SeriesCandidateOverlay).onSelect("athens"));

    expect(childOfType(SeriesCandidateOverlay)).toBeUndefined();
    expect(getChildProps(SeriesDetailSheetBody).series.id).toBe("athens");
  });
});

describe("MapCanvas（代表点へのホバー）", () => {
  /**
   * `over` の位置のマウスイベントに、`pointerType` の入力から来たことを足す。
   * `over` を渡さなければ、feature が無い位置のイベントにする。
   */
  function moveOn(
    pointerType: string | undefined,
    over: MapLayerMouseEvent = mouseEventOnBlank(),
  ): MapLayerMouseEvent {
    return {
      ...over,
      originalEvent: pointerType === undefined ? undefined : { pointerType },
    } as unknown as MapLayerMouseEvent;
  }

  /** `ms` ミリ秒だけ時間を進める。 */
  function wait(ms: number): void {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  }

  /** マウスを `over` の位置にホバーし、ツールチップが出るまでの待ちを明けさせる。 */
  function hoverAndWait(over: MapLayerMouseEvent): void {
    act(() => lastProps().onMouseMove?.(moveOn("mouse", over)));
    wait(TOOLTIP_SHOW_DELAY_MS);
  }

  /**
   * 地図の children にあるツールチップが並べているシリーズの id を返す。
   * ツールチップが無ければ undefined を返す。
   */
  function tooltipIds(): string[] | undefined {
    return childOfType(SeriesTooltipOverlay) === undefined
      ? undefined
      : getChildProps(SeriesTooltipOverlay).series.map(({ id }) => id);
  }

  beforeEach(() => {
    resetTooltipDelay();
    map.mockClear();
    stubDesktop(true);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // 描画の完了を待つ act は実時間の待ちを使うので、時間を止めるのは描画の後にする。
  async function renderWithFakeTimers(
    seriesList: SeriesList = SERIES,
  ): Promise<void> {
    await renderMapCanvas(ERAS, seriesList);
    vi.useFakeTimers();
  }

  it("マウスを代表点にホバーしても待ちが明けるまではツールチップを出さず、明けるとそのシリーズのツールチップを出し、選択は変えない", async () => {
    await renderWithFakeTimers();

    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );
    wait(TOOLTIP_SHOW_DELAY_MS - 1);

    expect(tooltipIds()).toBeUndefined();

    wait(1);

    expect(tooltipIds()).toEqual(["sparta"]);
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("ツールチップを出すとき、上をヘッダーの高さだけ空ける", async () => {
    await renderWithFakeTimers();

    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(getChildProps(SeriesTooltipOverlay).clearance.top).toBe(
      HEADER_HEIGHT_PX,
    );
  });

  it("同じ代表点の上でマウスが動き続けても、待ちを延ばさずツールチップを出す", async () => {
    await renderWithFakeTimers();

    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );
    wait(TOOLTIP_SHOW_DELAY_MS - 100);
    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );
    wait(100);

    expect(tooltipIds()).toEqual(["sparta"]);
  });

  it("待ちが明ける前に代表点から離れると、ツールチップを出さない", async () => {
    await renderWithFakeTimers();
    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );
    wait(TOOLTIP_SHOW_DELAY_MS - 1);

    act(() => lastProps().onMouseMove?.(moveOn("mouse")));
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(tooltipIds()).toBeUndefined();
  });

  it("ツールチップが出た後に離すと、すぐに消す", async () => {
    await renderWithFakeTimers();
    hoverAndWait(mouseEventOnPoint("sparta"));

    act(() => lastProps().onMouseLeave?.(moveOn("mouse")));

    expect(tooltipIds()).toBeUndefined();
  });

  it("ツールチップが出ている間に別の代表点へ移ると、待たずにそのツールチップへ替える", async () => {
    await renderWithFakeTimers(OVERLAPPING_SERIES);
    hoverAndWait(mouseEventOnPoint("sparta"));

    act(() =>
      lastProps().onMouseMove?.(
        moveOn("mouse", mouseEventOnPoint("okane-no-rekishi")),
      ),
    );

    expect(tooltipIds()).toEqual(["okane-no-rekishi"]);
  });

  it("ツールチップが消えてから待たずに出せる時間の内に別の代表点へホバーすると、待たずに出す", async () => {
    await renderWithFakeTimers();
    hoverAndWait(mouseEventOnPoint("sparta"));
    act(() => lastProps().onMouseMove?.(moveOn("mouse")));
    wait(TOOLTIP_SKIP_WINDOW_MS - 1);

    act(() =>
      lastProps().onMouseMove?.(
        moveOn("mouse", mouseEventOnPoint("okane-no-rekishi")),
      ),
    );

    expect(tooltipIds()).toEqual(["okane-no-rekishi"]);
  });

  it("ツールチップが消えてから待たずに出せる時間を過ぎると、また待ってから出す", async () => {
    await renderWithFakeTimers();
    hoverAndWait(mouseEventOnPoint("sparta"));
    act(() => lastProps().onMouseMove?.(moveOn("mouse")));
    wait(TOOLTIP_SKIP_WINDOW_MS);

    act(() =>
      lastProps().onMouseMove?.(moveOn("mouse", mouseEventOnPoint("sparta"))),
    );

    expect(tooltipIds()).toBeUndefined();
  });

  it("重なった代表点にホバーすると、重なったシリーズを全部ツールチップに並べる", async () => {
    await renderWithFakeTimers(OVERLAPPING_SERIES);

    hoverAndWait(mouseEventOnCluster("sparta", "athens"));

    expect(tooltipIds()).toEqual(["sparta", "athens"]);
  });

  it("タッチの入力ではツールチップを出さず、押した代表点のシリーズを選択する", async () => {
    await renderWithFakeTimers();
    const touched = moveOn("touch", mouseEventOnPoint("sparta"));

    queryRenderedFeatures.mockReturnValueOnce(touched.features as never);
    act(() => lastProps().onMouseMove?.(touched));
    wait(TOOLTIP_SHOW_DELAY_MS);
    act(() => lastProps().onClick?.(touched));

    expect(tooltipIds()).toBeUndefined();
    expect(seriesLayersProps().selectedSeries?.id).toBe("sparta");
  });

  /** window に `pointerType` を持つポインターのイベントを送る。 */
  function firePointer(
    type: "pointerdown" | "pointermove",
    pointerType: string,
  ) {
    const event = new Event(type, { bubbles: true });

    Object.defineProperty(event, "pointerType", { value: pointerType });
    act(() => {
      window.dispatchEvent(event);
    });
  }

  it("タッチで押した後に続く、`pointerType` を持たないマウスイベントではツールチップを出さず、マウスを動かすと出す", async () => {
    await renderWithFakeTimers();
    firePointer("pointerdown", "touch");

    act(() =>
      lastProps().onMouseMove?.(moveOn(undefined, mouseEventOnPoint("sparta"))),
    );
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(tooltipIds()).toBeUndefined();

    firePointer("pointermove", "mouse");
    hoverAndWait(mouseEventOnPoint("sparta"));

    expect(tooltipIds()).toEqual(["sparta"]);
  });

  it("候補の一覧が開いている間は、ツールチップを出さない", async () => {
    await renderWithFakeTimers(OVERLAPPING_SERIES);
    hoverAndWait(mouseEventOnCluster("sparta", "athens"));

    act(() =>
      lastProps().onClick?.(
        moveOn("mouse", mouseEventOnCluster("sparta", "athens")),
      ),
    );

    expect(childOfType(SeriesCandidateOverlay)).toBeDefined();
    expect(tooltipIds()).toBeUndefined();
  });
});

describe("MapCanvas（URL のクエリ文字列）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(true);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("URL にシリーズの id を持って開くと、そのシリーズの詳細カードが開く", async () => {
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: SPARTA },
    });
  });

  it("URL のシリーズで開くと、era の窓を選択中のシリーズの期間に固定し、URL の年を読まない", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    window.history.replaceState(null, "", "/?series=sparta&year=1825");
    await renderMapCanvas();

    expect(seriesLayersProps().currentWindow).toEqual(SPARTA_TIME_RANGE);
    expect(eraSliderProps().position).toBe(INITIAL_POSITION);
  });

  it("URL のシリーズで開くと、その代表点を一覧パネルと詳細カードの間の領域の中央に置いて地図を描き始める", async () => {
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();

    expect(lastProps().initialViewState).toMatchObject({
      longitude: SPARTA_COORDINATES[0],
      latitude: SPARTA_COORDINATES[1],
      padding: {
        top: 0,
        bottom: 0,
        left: PANEL_RIGHT_EDGE_PX,
        right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
      },
    });
  });

  it("スマホの幅で URL のシリーズで開くと、詳細のシートを half の段で出し、一覧のシートは peek の段で隠す", async () => {
    stubDesktop(false);
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();

    expect(detailSheetProps().stage).toBe("half");
    expect(bottomSheetProps().stage).toBe("peek");
    expect(sheetSwapProps("bottom-sheet").isShown).toBe(false);
  });

  it("URL のシリーズで開いても、地図を移さず、選択の動きも始めない", async () => {
    easeTo.mockClear();
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();

    expect(easeTo).not.toHaveBeenCalledWith(
      expect.objectContaining({ center: expect.anything() }),
    );
    expect(getChildProps(SelectionParticles).change).toBeNull();
  });

  it("URL が未知のシリーズの id を持てば、選択なしで開き、読み捨てた id を console.warn に出す", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    window.history.replaceState(null, "", "/?series=unknown");
    await renderMapCanvas();

    expect(childOfType(SeriesDetailCard)).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"unknown"'));
  });

  it("URL が読める値だけを持てば、console.warn に出さない", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    window.history.replaceState(null, "", "/?year=1825");
    await renderMapCanvas();

    expect(warn).not.toHaveBeenCalled();
  });

  it("URL の年で開くと、era スライダーをその年の位置に置く", async () => {
    window.history.replaceState(null, "", "/?year=1825");
    await renderMapCanvas();

    expect(eraSliderProps().position).toBe(0.8125);
  });

  it("シリーズを選ぶと、URL にシリーズの id を書いて履歴に積む", async () => {
    await renderMapCanvas();
    const lengthBefore = window.history.length;

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(window.location.search).toBe("?series=sparta");
    expect(window.history.length).toBe(lengthBefore + 1);
  });

  it("era スライダーを動かすと、待ちが明けた後に URL の年を書き換え、履歴に積まない", async () => {
    await renderMapCanvas();
    vi.useFakeTimers();
    const lengthBefore = window.history.length;

    act(() => eraSliderProps().onPositionChange(0.8125));
    act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS));

    expect(window.location.search).toBe("?year=1825");
    expect(window.history.length).toBe(lengthBefore);
  });

  it("era の位置を短い時間に 200 回変えても、待ちが明けるまで replaceState を呼ばず、明けた後に 1 回だけ呼ぶ", async () => {
    await renderMapCanvas();
    vi.useFakeTimers();
    const replaceState = vi.spyOn(window.history, "replaceState");

    for (let step = 1; step <= 200; step += 1) {
      act(() => eraSliderProps().onPositionChange(step / 200));
      act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS - 1));
    }

    expect(replaceState).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));

    expect(replaceState).toHaveBeenCalledOnce();
    expect(window.location.search).toBe("?year=1900");
  });

  it("era の位置を変えた直後にシリーズを選ぶと、選択を待たずに履歴へ積み、待っていた年の書き込みは選択後の URL を書き換えない", async () => {
    await renderMapCanvas();
    vi.useFakeTimers();
    const lengthBefore = window.history.length;

    act(() => eraSliderProps().onPositionChange(0.8125));
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(window.location.search).toBe("?series=sparta");
    expect(window.history.length).toBe(lengthBefore + 1);

    act(() => vi.advanceTimersByTime(ERA_URL_DEBOUNCE_MS));

    expect(window.location.search).toBe("?series=sparta");
  });

  it("era の位置を変えても、絞り込みのタグが変わらなければ、シリーズのレイヤへ渡す事物の参照は変わらない", async () => {
    await renderMapCanvas();
    const lociBefore = seriesLayersProps().loci;

    act(() => eraSliderProps().onPositionChange(0.8125));

    expect(seriesLayersProps().loci).toBe(lociBefore);

    act(() => seriesPanelProps().onSelectedTagsChange(["集団"]));

    expect(seriesLayersProps().loci).not.toBe(lociBefore);
  });

  it("ブラウザの戻るで URL が変わると、選択を URL から読み直し、履歴に積み増さない", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    const lengthBefore = window.history.length;

    act(() => {
      window.history.replaceState(null, "", "/?year=1850");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(childOfType(SeriesDetailCard)).toBeUndefined();
    expect(window.location.search).toBe("?year=1850");
    expect(window.history.length).toBe(lengthBefore);
  });

  it("ブラウザの戻るで URL がシリーズを指すと、一覧から選んだときと同じくその代表点へ地図の中心を移す", async () => {
    await renderMapCanvas();
    easeTo.mockClear();

    act(() => {
      window.history.replaceState(null, "", "/?series=sparta");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: SPARTA },
    });
    expect(easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: SPARTA_COORDINATES }),
    );
  });

  it("詳細カードを閉じて選択を外した後に、ブラウザの戻るで URL がシリーズを指すと、詳細カードを開き直す", async () => {
    await renderMapCanvas();

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    act(() => getChildProps(SeriesDetailCard).onOpenChange(false));
    act(() => {
      eraSliderProps().onDeselect();
    });

    act(() => {
      window.history.replaceState(null, "", "/?series=sparta");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(getChildProps(SeriesDetailCard)).toMatchObject({
      series: SPARTA,
      isOpen: true,
    });
  });

  it("スマホの幅でブラウザの戻るで URL がシリーズを指すと、詳細のシートを half の段で出す", async () => {
    stubDesktop(false);
    await renderMapCanvas();

    act(() => {
      window.history.replaceState(null, "", "/?series=sparta");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(detailSheetProps().stage).toBe("half");
    expect(sheetSwapProps("detail-sheet").isShown).toBe(true);
  });
});

/** 地図の操作を止めるために `MapCanvas` が地図へ渡すハンドラの props の名前。 */
const MAP_HANDLER_PROPS = [
  "dragPan",
  "scrollZoom",
  "boxZoom",
  "doubleClickZoom",
  "touchZoomRotate",
  "keyboard",
] as const;

/** 直近のレンダリングで地図へ渡した、操作のハンドラの props を返す。 */
function mapHandlerProps(): Record<string, unknown> {
  const props = lastProps();

  return Object.fromEntries(
    MAP_HANDLER_PROPS.map((name) => [name, props[name]]),
  );
}

/** デスクトップの幅の一覧パネルが区画を切り替えるタブへ渡す値を、一覧パネルの props から求めて返す。 */
function panelModeTabsProps(): ComponentProps<typeof SeriesListModeSwitch> {
  const panel = seriesPanelProps();

  return {
    isCrossThemeOpen: panel.isCrossThemeOpen,
    seriesOnMapCount: panel.seriesOnMap.length,
    crossThemeCount: panel.crossThemeSeries.length,
    onCrossThemeOpenChange: panel.onCrossThemeOpenChange,
  };
}

/** デスクトップの幅の一覧パネルのタブで、横断テーマを開くか（`isOpen`）を選ぶ。 */
function pressPanelModeTab(isOpen: boolean): void {
  act(() => panelModeTabsProps().onCrossThemeOpenChange(isOpen));
}

describe("MapCanvas（地図の回転と傾き）", () => {
  beforeEach(() => {
    map.mockClear();
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    { width: "デスクトップ", isDesktop: true, dragRotate: false },
    { width: "スマホ", isDesktop: false, dragRotate: true },
  ])(
    "$width の幅では、ドラッグで回せるかを $dragRotate にし、傾けられなくする",
    async ({ isDesktop, dragRotate }) => {
      stubDesktop(isDesktop);
      await renderMapCanvas();

      expect(lastProps()).toMatchObject({
        dragRotate,
        touchPitch: false,
        maxPitch: 0,
      });
    },
  );
});

describe("MapCanvas（横断テーマのモード）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(true);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("モードの外では、一覧パネルのタブに件数を渡して地図のシリーズを選ばせ、地図を淡くする層を置かない", async () => {
    await renderMapCanvas();

    expect(panelModeTabsProps()).toMatchObject({
      isCrossThemeOpen: false,
      crossThemeCount: 1,
    });
    expect(hasChildWithData("data-cross-theme-veil")).toBe(false);
    expect(Object.values(mapHandlerProps())).toEqual(
      MAP_HANDLER_PROPS.map(() => true),
    );
  });

  it("タブでモードに入ると、一覧パネルに位置なしのシリーズを並べさせ、era スライダーの代わりに対象外の知らせを置き、地図を淡くする層を置いて点を消す", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);

    expect(seriesPanelProps()).toMatchObject({
      isCrossThemeOpen: true,
      crossThemeSeries: [OKANE],
    });
    expect(childOfType(DesktopEraSlider)).toBeUndefined();
    expect(hasChildWithData("data-cross-theme-notice")).toBe(true);
    expect(hasChildWithData("data-cross-theme-veil")).toBe(true);
    expect(seriesLayersProps().loci.features).toEqual([]);
  });

  it("モードの間は、地図の操作のハンドラをすべて止め、地図の点を押しても選択しない", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);

    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));

    expect(Object.values(mapHandlerProps())).toEqual(
      MAP_HANDLER_PROPS.map(() => false),
    );
    expect(lastProps().dragRotate).toBe(false);
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("地図のシリーズを選んでいる間にモードに入ると、選択を外す", async () => {
    await renderMapCanvas();
    act(() => lastProps().onClick?.(mouseEventOnPoint("sparta")));
    pressPanelModeTab(true);

    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(childOfType(SeriesDetailCard)).toBeUndefined();
  });

  it("地図のシリーズを選んだ後にモードに入って出ても、地図を動かさない", async () => {
    await renderMapCanvas();
    selectFromPanel("sparta");
    easeTo.mockClear();

    pressPanelModeTab(true);
    pressPanelModeTab(false);

    expect(easeTo).not.toHaveBeenCalled();
  });

  it("タグの列は閉じた状態から始まり、開いたままモードに出入りしても開いたままにする", async () => {
    await renderMapCanvas();
    expect(seriesPanelProps().isTagFilterOpen).toBe(false);

    act(() => seriesPanelProps().onTagFilterOpenChange(true));
    expect(seriesPanelProps().isTagFilterOpen).toBe(true);

    pressPanelModeTab(true);
    expect(seriesPanelProps().isTagFilterOpen).toBe(true);

    pressPanelModeTab(false);
    expect(seriesPanelProps().isTagFilterOpen).toBe(true);
  });

  it("モードの間は、一覧パネルのタグを横断テーマのシリーズのタグから並べさせる", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);

    expect(seriesPanelProps().tags).toEqual(getPanelTags([OKANE], []));
  });

  it("モードの一覧でシリーズを選ぶと、モードを保ったまま、そのシリーズの詳細カードを開く", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");

    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: OKANE },
    });
    expect(seriesPanelProps()).toMatchObject({
      isCrossThemeOpen: true,
      selectedSeriesId: "okane-no-rekishi",
    });
  });

  it("モードの一覧でシリーズを選んでも、地図のタブには選択が無いときの地図のシリーズの件数を渡す", async () => {
    await renderMapCanvas();
    act(() => eraSliderProps().onPositionChange(0.3));

    const countBeforeMode = panelModeTabsProps().seriesOnMapCount;

    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");

    expect(panelModeTabsProps().seriesOnMapCount).toBe(countBeforeMode);
    expect(countBeforeMode).toBeGreaterThan(0);
  });

  it("「地図のシリーズ」のタブでモードから出ると、横断テーマの選択を外し、era スライダー・地図の点・地図の操作を戻す", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");
    pressPanelModeTab(false);

    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(seriesPanelProps().isCrossThemeOpen).toBe(false);
    expect(childOfType(DesktopEraSlider)).toBeDefined();
    expect(hasChildWithData("data-cross-theme-veil")).toBe(false);
    expect(seriesLayersProps().loci.features).not.toEqual([]);
    expect(Object.values(mapHandlerProps())).toEqual(
      MAP_HANDLER_PROPS.map(() => true),
    );
  });

  it("モードの外では一覧パネルと詳細カードに閉じるボタンを出させ、モードの間は出させない", async () => {
    await renderMapCanvas();
    selectFromPanel("sparta");

    expect(seriesPanelProps().isCollapsible).toBe(true);
    expect(getChildProps(SeriesDetailCard).isCollapsible).toBe(true);

    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");

    expect(seriesPanelProps().isCollapsible).toBe(false);
    expect(getChildProps(SeriesDetailCard).isCollapsible).toBe(false);
  });

  it("モードの間は、シリーズを選んで詳細カードが開いても、選択を外して閉じても、地図を動かさない", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);
    easeTo.mockClear();

    selectFromPanel("okane-no-rekishi");

    expect(childOfType(SeriesDetailCard)).toBeDefined();

    vi.useFakeTimers();
    act(() => getChildProps(SeriesDetailCard).onOpenChange(false));
    vi.useRealTimers();

    expect(easeTo).not.toHaveBeenCalled();
  });

  it("URL が位置なしのシリーズを指して開くと、モードに入った状態でそのシリーズの詳細カードを開く", async () => {
    window.history.replaceState(null, "", "/?series=okane-no-rekishi");
    await renderMapCanvas();

    expect(seriesPanelProps()).toMatchObject({
      isCrossThemeOpen: true,
      selectedSeriesId: "okane-no-rekishi",
    });
    expect(childOfType(SeriesDetailCard)).toMatchObject({
      props: { series: OKANE },
    });
  });

  it("モードの間にブラウザの戻るで URL が代表点を持つシリーズを指すと、モードから出てそのシリーズを選ぶ", async () => {
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();
    pressPanelModeTab(true);

    act(() => {
      window.history.replaceState(null, "", "/?series=sparta");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(seriesLayersProps().selectedSeries?.id).toBe("sparta");
    expect(hasChildWithData("data-cross-theme-veil")).toBe(false);
  });
});

describe("MapCanvas（スマホの幅の横断テーマのモード）", () => {
  beforeEach(() => {
    map.mockClear();
    stubDesktop(false);
    stubFetch({ ok: true, json: () => Promise.resolve(BASEMAP_STYLE) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** シートの取っ手の下に置いたトグルで、横断テーマを開くか（`isOpen`）を選ぶ。 */
  function pressSheetModeToggle(isOpen: boolean): void {
    act(() =>
      propsOfElement(
        bottomSheetProps().modeSwitch,
        SeriesListModeSwitch,
      ).onCrossThemeOpenChange(isOpen),
    );
  }

  /** シートの一覧の props を返す。 */
  function sheetListProps(): ComponentProps<typeof SeriesPanelBody> {
    return getChildProps(SeriesPanelBody);
  }

  it("トグルでモードに入ると、シートを expanded の段にして横断テーマの一覧を入れ、era スライダーを入れず領域も隠させ、上の中央に対象外の知らせを置く", async () => {
    await renderMapCanvas();
    pressSheetModeToggle(true);

    expect(bottomSheetProps().stage).toBe("expanded");
    expect(bottomSheetProps().eraSlider?.slider).toBe(false);
    expect(bottomSheetProps().eraSlider?.hasRestoreButton).toBe(false);
    expect(sheetListProps()).toMatchObject({
      isCrossThemeOpen: true,
      crossThemeSeries: [OKANE],
    });
    expect(bottomSheetProps().eraSlider?.isShown).toBe(false);
    expect(hasChildWithData("data-cross-theme-notice")).toBe(true);
  });

  it("モードの中で選んだシリーズの詳細のシートはモードのトグルを置かず、× で選択が外れて expanded の段の横断テーマの一覧へ戻る", async () => {
    await renderMapCanvas();
    pressSheetModeToggle(true);

    vi.useFakeTimers();
    act(() => sheetListProps().onSelect("okane-no-rekishi"));
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));

    expect(detailSheetProps().modeSwitch).toBeNull();

    act(() => {
      getChildProps(SeriesDetailSheetBody).onDeselect();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    vi.useRealTimers();

    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(sheetListProps().isCrossThemeOpen).toBe(true);
    expect(bottomSheetProps().stage).toBe("expanded");
  });

  it("モードの中でシリーズを選んでも、シートを expanded の段のまま保つ", async () => {
    await renderMapCanvas();
    pressSheetModeToggle(true);

    vi.useFakeTimers();
    act(() => sheetListProps().onSelect("okane-no-rekishi"));
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
    vi.useRealTimers();

    expect(bottomSheetProps().stage).toBe("expanded");
  });

  it("トグルの「地図」でモードから出ると、モードの中で段を変えていても、シートをモードに入る前の段へ戻す", async () => {
    await renderMapCanvas();
    act(() => bottomSheetProps().onStageChange("half"));
    pressSheetModeToggle(true);
    act(() => bottomSheetProps().onStageChange("peek"));
    pressSheetModeToggle(false);

    expect(bottomSheetProps().stage).toBe("half");
  });

  it("モードの中で段を変えてから出て入り直すと、シートを expanded の段にする", async () => {
    await renderMapCanvas();
    pressSheetModeToggle(true);
    act(() => bottomSheetProps().onStageChange("half"));
    pressSheetModeToggle(false);
    pressSheetModeToggle(true);

    expect(bottomSheetProps().stage).toBe("expanded");
  });

  it("位置なしのシリーズの URL で開いてからモードを出ると、シートを peek の段にする", async () => {
    window.history.replaceState(null, "", "/?series=okane-no-rekishi");
    await renderMapCanvas();
    pressSheetModeToggle(false);

    expect(bottomSheetProps().stage).toBe("peek");
  });

  it("URL が位置なしのシリーズを指して開くと、シートを expanded の段で開く", async () => {
    window.history.replaceState(null, "", "/?series=okane-no-rekishi");
    await renderMapCanvas();

    expect(bottomSheetProps().stage).toBe("expanded");
  });

  it("トグルの「地図」で、シートの一覧を地図のシリーズへ戻し、対象外の知らせを消す", async () => {
    await renderMapCanvas();
    pressSheetModeToggle(true);
    pressSheetModeToggle(false);

    expect(sheetListProps().isCrossThemeOpen).toBe(false);
    expect(hasChildWithData("data-cross-theme-notice")).toBe(false);
  });
});
