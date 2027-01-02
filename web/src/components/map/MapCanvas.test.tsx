/**
 * 検証するのは、フックの値を地図と配置の部品へ渡す配線であって、地図の描画ではない。
 * 受け取った props から何を描くかは、部品ごとのテスト（`DesktopMapOverlays.test.tsx`・`MobileMapSheet.test.tsx` など）が検証する。
 *
 * MapLibre 本体は jsdom で描画できないので、`react-map-gl/maplibre` を `__fixtures__/fake-map.ts` の部品に差し替える。
 * この部品は `ref` に入れる地図の `panBy` も `easeTo` の呼び出しとして記録するので、カメラの移動と視野のずらしは `easeTo` の呼び出しで判定する。
 */

import { act, render } from "@testing-library/react";
import type { ComponentProps } from "react";
import type { ErrorEvent as MapErrorEvent } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BASEMAP_STYLE } from "@/components/map/__fixtures__/basemap-style";
import {
  childOfType,
  easeTo,
  getChildProps,
  hasChildWithData,
  lastProps,
  mapMock,
} from "@/components/map/__fixtures__/fake-map";
import {
  ATHENS,
  ERAS,
  INITIAL_POSITION,
  LOCI,
  OKANE,
  OVERLAPPING_SERIES,
  PRESENT_END,
  SERIES,
  SPARTA,
  SPARTA_COORDINATES,
} from "@/components/map/__fixtures__/map-catalog";
import { mouseEventOn } from "@/components/map/__fixtures__/map-events";
import BasemapErrorCover from "@/components/map/basemap/BasemapErrorCover";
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
import SeriesCandidateOverlay from "@/components/series-candidates/SeriesCandidateOverlay";
import SeriesTooltipOverlay from "@/components/series-tooltip/SeriesTooltipOverlay";
import {
  resetTooltipDelay,
  TOOLTIP_SHOW_DELAY_MS,
} from "@/components/tooltip/use-tooltip-delay";
import { type CurrentWindow, currentWindow } from "@/lib/era/window";
import { toBasemapColorStyle } from "@/lib/map/basemap-colors";
import { toJapaneseLabelStyle } from "@/lib/map/basemap-labels";
import {
  DESKTOP_INITIAL_VIEW_STATE,
  INITIAL_VIEW_STATE,
  MAP_WORKER_URL,
} from "@/lib/map/config";
import { CLUSTER_UNDERLAY_LAYER } from "@/lib/map/layers/cluster";
import {
  getLocusColors,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
} from "@/lib/map/layers/series-circle";
import { SERIES_UNDERLAY_LAYER } from "@/lib/map/layers/shared";
import type { SeriesList } from "@/lib/schema/series";
import { listPanelSeries, listSeriesOnMap } from "@/lib/series/series-panel";
import { getPanelTags } from "@/lib/series/tag-filter";

vi.mock("react-map-gl/maplibre", async () => {
  const { mapMock } = await import("@/components/map/__fixtures__/fake-map");

  return { default: mapMock };
});

// fetchEpisodes の Promise を解決させない。
// 解決すると act の外で setEpisodes が走り、props の受け渡しだけを検証するテストが取得の完了待ちになる。
vi.mock("@/lib/episodes", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/episodes")>()),
  fetchEpisodes: () => new Promise(() => {}),
}));

/** デスクトップの幅で、一覧パネルと詳細カードの間の領域だけを残す視野の余白。 */
const PADDING_BETWEEN_PANEL_AND_CARD = {
  top: 0,
  bottom: 0,
  left: PANEL_RIGHT_EDGE_PX,
  right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
};

/** グローバルの `matchMedia` を、デスクトップの幅の条件に当たるかが `matches` のモックに差し替える。 */
function stubDesktop(matches: boolean): void {
  vi.stubGlobal("matchMedia", () => ({
    matches,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => {
  resetTooltipDelay();
  mapMock.mockClear();
  easeTo.mockClear();
  stubDesktop(true);
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => BASEMAP_STYLE })),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();

  // MapCanvas は選択と era の位置を URL のクエリ文字列へ書き、jsdom の URL はテストをまたいで残る。
  // 前のテストの選択を次のテストが URL から読まないように、テストごとにクエリ文字列を消す。
  window.history.replaceState(null, "", "/");
});

/**
 * `seriesList` をシリーズの全件に持つ MapCanvas を描画し、ベースマップのスタイルの取得が終わるまで待つ。
 * 取得が終わるまで MapCanvas は地図を描かないので、待たないと MapLibreMap のモックが呼ばれない。
 */
async function renderMapCanvas(seriesList: SeriesList = SERIES): Promise<void> {
  await act(async () => {
    render(
      <MapCanvas
        loci={LOCI}
        seriesList={seriesList}
        eras={ERAS}
        presentEnd={PRESENT_END}
      />,
    );
  });
}

/** デスクトップの幅で地図の上に重ねる部品（`DesktopMapOverlays`）の props を返す。 */
function overlaysProps(): ComponentProps<typeof DesktopMapOverlays> {
  return getChildProps(DesktopMapOverlays);
}

/** スマホの幅で地図の上に重ねる部品（`MobileMapSheet`）の props を返す。 */
function sheetProps(): ComponentProps<typeof MobileMapSheet> {
  return getChildProps(MobileMapSheet);
}

/** 地図の children にある SeriesLayers の props を返す。 */
function seriesLayersProps(): ComponentProps<typeof SeriesLayers> {
  return getChildProps(SeriesLayers);
}

/** 地図の、`seriesIds` の代表点かクラスターを押し、渡さなければ `Locus` の無い地点を押す。 */
function clickMap(...seriesIds: string[]): void {
  act(() => lastProps().onClick?.(mouseEventOn(...seriesIds)));
}

/** 配置の部品の押下（`press`）の後、波を見せるために反映を待たせる時間を進める。 */
function pressAndWait(press: () => void): void {
  vi.useFakeTimers();
  act(press);
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

/** デスクトップの一覧パネルで `seriesId` のシリーズを押し、選択されるまで待つ。 */
function selectFromPanel(seriesId: string): void {
  pressAndWait(() => overlaysProps().onSelect(seriesId));
}

/** デスクトップの era スライダーの「選択を解除」を押し、選択が外れるまで待つ。 */
function deselectFromEraSlider(): void {
  pressAndWait(() => {
    overlaysProps().onDeselect();
  });
}

/** デスクトップの era スライダーを `position` へ動かす。 */
function moveEraSlider(position: number): void {
  act(() => overlaysProps().eraSliderValues.onPositionChange(position));
}

/** era スライダーの位置（`position`）が指すカレントウィンドウを返す。 */
function getWindowAt(position: number): CurrentWindow {
  return currentWindow({ position, eras: ERAS, presentEnd: PRESENT_END });
}

/** 一覧パネルのタグの列で、絞り込みのタグを `tags` に変える。 */
function changeTags(tags: string[]): void {
  act(() => overlaysProps().list.onSelectedTagsChange(tags));
}

describe("MapCanvas が地図へ渡す設定", () => {
  it("取得したスタイルを、地名を日本語に、色を公開画面の配色にしてから渡す", async () => {
    await renderMapCanvas();

    expect(lastProps().mapStyle).toEqual(
      toBasemapColorStyle(toJapaneseLabelStyle(BASEMAP_STYLE)),
    );
  });

  it("スタイルの取得が終わるまで地図を描かない", async () => {
    vi.stubGlobal("fetch", () => new Promise(() => {}));

    await renderMapCanvas();

    expect(mapMock).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: "デスクトップの幅で一覧パネルが開いていれば、デスクトップの幅のカメラ位置と、左に一覧パネルの右端までの幅の padding",
      isDesktop: true,
      viewState: DESKTOP_INITIAL_VIEW_STATE,
      padding: { top: 0, bottom: 0, right: 0, left: PANEL_RIGHT_EDGE_PX },
    },
    {
      name: "デスクトップの幅でなければ、スマホの幅のカメラ位置と、上にヘッダーの高さの padding",
      isDesktop: false,
      viewState: INITIAL_VIEW_STATE,
      padding: { top: HEADER_HEIGHT_PX, bottom: 0, right: 0, left: 0 },
    },
  ])(
    "初期の視野に、$name を渡す",
    async ({ isDesktop, viewState, padding }) => {
      stubDesktop(isDesktop);
      await renderMapCanvas();

      expect(lastProps().initialViewState).toEqual({
        ...viewState,
        padding,
      });
    },
  );

  it("スタイルを読み終える前に地図が error を出すと、地図を表示できなかった知らせを地図の上に出す", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderMapCanvas();

    expect(childOfType(BasemapErrorCover)).toBeNull();

    act(() =>
      lastProps().onError?.({
        error: new Error("ベースマップの取得に失敗した"),
        target: { getStyle: () => undefined },
      } as unknown as MapErrorEvent),
    );

    expect(childOfType(BasemapErrorCover)).not.toBeNull();
  });

  it.each([
    { name: "拡大の上限にズーム 10", props: { maxZoom: 10 } },
    { name: "worker の在り処", props: { workerUrl: MAP_WORKER_URL } },
    {
      name: "出典表記を、幅の狭い地図でもボタンに隠さず全文で出す設定",
      props: { attributionControl: { compact: false } },
    },
    {
      name: "クリックを検出する相手に、代表点・選択中の代表点・クラスターの淡い円のレイヤだけ",
      props: {
        interactiveLayerIds: [
          SERIES_UNDERLAY_LAYER.id,
          SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
          CLUSTER_UNDERLAY_LAYER.id,
        ],
      },
    },
  ])("$name を渡す", async ({ props }) => {
    await renderMapCanvas();

    expect(lastProps()).toMatchObject(props);
  });

  it("Locus に入ったときだけ cursor を pointer にする", async () => {
    await renderMapCanvas();

    expect(lastProps().cursor).not.toBe("pointer");

    act(() => lastProps().onMouseEnter?.(mouseEventOn("sparta")));

    expect(lastProps().cursor).toBe("pointer");

    act(() => lastProps().onMouseLeave?.(mouseEventOn()));

    expect(lastProps().cursor).not.toBe("pointer");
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

describe("MapCanvas の era の位置", () => {
  it("era スライダーは 19 世紀の区間の中央から始まり、その位置の窓をシリーズのレイヤへ渡す", async () => {
    await renderMapCanvas();

    expect(overlaysProps().eraSliderValues).toMatchObject({
      eras: ERAS,
      presentEnd: PRESENT_END,
      position: INITIAL_POSITION,
    });
    expect(seriesLayersProps().currentWindow).toEqual(
      getWindowAt(INITIAL_POSITION),
    );
  });

  it("スライダーが動くと、シリーズのレイヤへ渡すカレントウィンドウと、一覧パネルへ渡す地図に出ているシリーズが、動いた先の窓のものに変わる", async () => {
    await renderMapCanvas();

    moveEraSlider(0.9);

    expect(overlaysProps().eraSliderValues.position).toBe(0.9);
    expect(seriesLayersProps().currentWindow).toEqual(getWindowAt(0.9));
    expect(overlaysProps().list.seriesOnMap).toEqual(
      listPanelSeries({
        seriesList: SERIES,
        loci: LOCI,
        currentWindow: getWindowAt(0.9),
      }),
    );
  });

  it("シリーズを選んでいる間は、era スライダーとシリーズのレイヤのカレントウィンドウをそのシリーズの timeRange に固定し、スライダーを動かしても位置を変えず、選択を外すと元の位置の窓へ戻す", async () => {
    await renderMapCanvas();

    clickMap("sparta");
    moveEraSlider(0.9);

    expect(overlaysProps().eraSliderValues).toMatchObject({
      position: INITIAL_POSITION,
      lockedWindow: SPARTA.timeRange,
    });
    expect(seriesLayersProps().currentWindow).toEqual(SPARTA.timeRange);

    deselectFromEraSlider();

    expect(overlaysProps().eraSliderValues.lockedWindow).toBeNull();
    expect(seriesLayersProps().currentWindow).toEqual(
      getWindowAt(INITIAL_POSITION),
    );
  });
});

describe("MapCanvas の選択", () => {
  it.each([
    { from: "事物のクリック", select: () => clickMap("sparta") },
    { from: "一覧パネル", select: () => selectFromPanel("sparta") },
  ])(
    "$from で選んだシリーズを、候補の一覧を出さずに、詳細カード・一覧パネル・シリーズのレイヤへ渡す",
    async ({ select }) => {
      await renderMapCanvas();

      select();

      expect(overlaysProps().detail?.series).toBe(SPARTA);
      expect(overlaysProps().list.selectedSeriesId).toBe("sparta");
      expect(seriesLayersProps().selectedSeries).toBe(SPARTA);
      expect(childOfType(SeriesCandidateOverlay)).toBeNull();
    },
  );

  it("選択中に事物の無い所をクリックしても選択を外さず、「選択を解除」を押すと、詳細カード・一覧パネル・シリーズのレイヤへ選択が無いときの null を渡す", async () => {
    await renderMapCanvas();

    clickMap("sparta");
    clickMap();

    expect(overlaysProps().detail?.series).toBe(SPARTA);
    expect(overlaysProps().list.selectedSeriesId).toBe("sparta");

    deselectFromEraSlider();

    expect(overlaysProps().detail).toBeNull();
    expect(overlaysProps().list.selectedSeriesId).toBeNull();
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it.each([
    { name: "選択が無いうちは、窓と重なるシリーズ", selection: null },
    {
      name: "シリーズを選ぶと、そのシリーズを先頭に、年が重なるシリーズ",
      selection: { series: SPARTA, contemporarySeries: [ATHENS] },
    },
  ])(
    "$name を一覧パネルへ、その事物と色をシリーズのレイヤへ渡す",
    async ({ selection }) => {
      await renderMapCanvas(OVERLAPPING_SERIES);

      if (selection !== null) {
        selectFromPanel(selection.series.id);
      }

      const { currentWindow, loci, locusColors } = seriesLayersProps();

      expect(overlaysProps().list.seriesOnMap).toEqual(
        listSeriesOnMap({
          seriesList: OVERLAPPING_SERIES,
          loci: LOCI,
          currentWindow,
          selection,
        }),
      );
      expect(loci).toEqual(LOCI);
      expect(locusColors).toEqual(
        getLocusColors({ currentWindow, loci, selection }),
      );
    },
  );
});

describe("MapCanvas の地図の中心の移動", () => {
  it.each([
    { from: "一覧パネル", select: () => selectFromPanel("sparta") },
    { from: "事物のクリック", select: () => clickMap("sparta") },
  ])(
    "$from で代表点を持つシリーズを選ぶと、代表点を一覧パネルと詳細カードの間の領域の中央へ移す",
    async ({ select }) => {
      await renderMapCanvas();

      select();

      expect(easeTo).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          center: SPARTA_COORDINATES,
          padding: PADDING_BETWEEN_PANEL_AND_CARD,
        }),
      );
    },
  );

  it("スマホの幅でシリーズを選ぶと、代表点をヘッダーと half の段のシートの間の領域の中央へ、一度だけ移す", async () => {
    stubDesktop(false);
    vi.stubGlobal("innerHeight", 800);
    await renderMapCanvas();

    pressAndWait(() => sheetProps().onSelect("sparta"));
    // モックはシートを描かないので、シートが half の段になって報告する高さを渡す。
    act(() => sheetProps().onTargetHeightChange(400));

    expect(easeTo).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        center: SPARTA_COORDINATES,
        padding: { top: HEADER_HEIGHT_PX, bottom: 400, left: 0, right: 0 },
      }),
    );
  });

  it("位置なしのシリーズを選んでも、地図を動かさない", async () => {
    await renderMapCanvas();

    selectFromPanel("okane-no-rekishi");

    expect(overlaysProps().detail?.series).toBe(OKANE);
    expect(easeTo).not.toHaveBeenCalled();
  });

  it("選択のほかに、一覧パネル・詳細カード・横断テーマのモードを開閉しても、地図を動かさない", async () => {
    await renderMapCanvas();
    selectFromPanel("sparta");
    easeTo.mockClear();

    for (const isOpen of [false, true]) {
      act(() => overlaysProps().onPanelOpenChange(isOpen));
      act(() => overlaysProps().onDetailCardOpenChange(isOpen));
      expect(overlaysProps()).toMatchObject({
        isPanelOpen: isOpen,
        isDetailCardOpen: isOpen,
      });
    }

    for (const isOpen of [true, false]) {
      act(() => overlaysProps().onCrossThemeOpenChange(isOpen));
    }

    expect(easeTo).not.toHaveBeenCalled();
  });
});

describe("MapCanvas の、年表のカードが指すシリーズ", () => {
  it("カードがシリーズを指すと、その id を年表へ渡し、地図も選択も動かさない", async () => {
    await renderMapCanvas(OVERLAPPING_SERIES);
    selectFromPanel("sparta");
    easeTo.mockClear();

    act(() => overlaysProps().highlight.onChange("athens"));

    expect(overlaysProps().highlight.seriesId).toBe("athens");
    expect(overlaysProps().detail?.series).toBe(SPARTA);
    expect(easeTo).not.toHaveBeenCalled();
  });
});

describe("MapCanvas のタグの絞り込み", () => {
  it("一覧パネルでタグを選ぶと、シリーズのレイヤへ渡す事物と一覧パネルのシリーズが、そのタグを持つシリーズに絞られ、地図の上の解除のボタンを押すと絞る前に戻る", async () => {
    await renderMapCanvas();

    changeTags(["経済"]);

    expect(overlaysProps().list).toMatchObject({
      selectedTags: ["経済"],
      tags: getPanelTags([], ["経済"]),
      seriesOnMap: [],
    });
    expect(seriesLayersProps().loci.features).toEqual([]);

    pressAndWait(() => {
      overlaysProps().onTagsClear();
    });

    expect(overlaysProps().list.selectedTags).toEqual([]);
    expect(seriesLayersProps().loci).toEqual(LOCI);
  });

  it("選択中は絞り込みを適用せず、選択を外すと元の絞り込みへ戻す", async () => {
    await renderMapCanvas();

    clickMap("sparta");
    const unfilteredLoci = seriesLayersProps().loci;
    const unfilteredSeries = overlaysProps().list.seriesOnMap;
    deselectFromEraSlider();

    changeTags(["経済"]);
    expect(seriesLayersProps().loci.features).toEqual([]);

    selectFromPanel("sparta");
    expect(seriesLayersProps().loci).toEqual(unfilteredLoci);
    expect(overlaysProps().list.seriesOnMap).toEqual(unfilteredSeries);

    deselectFromEraSlider();
    expect(overlaysProps().list.selectedTags).toEqual(["経済"]);
    expect(seriesLayersProps().loci.features).toEqual([]);
  });

  it("era の位置を変えても、絞り込みのタグが変わらなければ、シリーズのレイヤへ渡す事物の参照は変わらない", async () => {
    await renderMapCanvas();
    const lociBefore = seriesLayersProps().loci;

    moveEraSlider(0.8125);

    expect(seriesLayersProps().loci).toBe(lociBefore);

    changeTags(["集団"]);

    expect(seriesLayersProps().loci).not.toBe(lociBefore);
  });
});

describe("MapCanvas（スマホの幅）", () => {
  beforeEach(() => stubDesktop(false));

  it("一覧パネルと詳細カードの代わりにシートを置き、地図の点を押すと、そのシリーズの詳細のシートを half の段にする", async () => {
    await renderMapCanvas();

    expect(childOfType(DesktopMapOverlays)).toBeNull();

    act(() => sheetProps().onDetailStageChange("peek"));
    clickMap("sparta");

    expect(sheetProps().detailStage).toBe("half");
    expect(sheetProps().detail?.series).toBe(SPARTA);
  });

  it("一覧の行と詳細の × を押しても、押したところの波が見える間は選択を変えない", async () => {
    await renderMapCanvas();
    vi.useFakeTimers();

    act(() => sheetProps().onSelect("sparta"));
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS - 1));
    expect(sheetProps().detail).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    act(() => {
      sheetProps().onDeselect();
    });
    act(() => vi.advanceTimersByTime(PRESS_WAIT_MS - 1));
    expect(sheetProps().detail?.series).toBe(SPARTA);

    act(() => vi.advanceTimersByTime(1));
    expect(sheetProps().detail).toBeNull();
  });

  it("重なった代表点を押すと、シートの段を変えず、地図の上の候補の一覧に 2 シリーズを並べ、下をシートの目標の高さだけ空ける", async () => {
    await renderMapCanvas(OVERLAPPING_SERIES);
    const stage = sheetProps().listStage;

    act(() => sheetProps().onTargetHeightChange(300));
    clickMap("sparta", "athens");

    const { candidates, clearance } = getChildProps(SeriesCandidateOverlay);

    expect(sheetProps().listStage).toBe(stage);
    expect(candidates.map(({ id }) => id)).toEqual(["sparta", "athens"]);
    expect(clearance.bottom).toBe(300);
  });

  it("トグルで横断テーマのモードに入ると、シートを expanded の段にして上の中央に対象外の知らせを置き、「地図」で知らせを消す", async () => {
    await renderMapCanvas();

    act(() => sheetProps().onCrossThemeOpenChange(true));

    expect(sheetProps().listStage).toBe("expanded");
    expect(sheetProps().list).toMatchObject({
      isCrossThemeOpen: true,
      crossThemeSeries: [OKANE],
    });
    expect(hasChildWithData("data-cross-theme-notice")).toBe(true);

    act(() => sheetProps().onCrossThemeOpenChange(false));

    expect(sheetProps().list.isCrossThemeOpen).toBe(false);
    expect(hasChildWithData("data-cross-theme-notice")).toBe(false);
  });
});

describe("MapCanvas（重なった代表点の選び分け）", () => {
  it("同じ座標の事物を押すと、候補の一覧に 2 シリーズが並び、上をヘッダーの高さだけ空け、選択はまだ変わらない", async () => {
    await renderMapCanvas(OVERLAPPING_SERIES);

    clickMap("sparta", "athens");

    const { candidates, clearance } = getChildProps(SeriesCandidateOverlay);

    expect(candidates.map(({ id }) => id)).toEqual(["sparta", "athens"]);
    expect(clearance).toMatchObject({ top: HEADER_HEIGHT_PX, bottom: 0 });
    expect(overlaysProps().detail).toBeNull();
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it.each(["sparta", "athens"])(
    "候補の一覧で %s の行を押すと、そのシリーズを選択して詳細カードを出し、候補の一覧を閉じる",
    async (seriesId) => {
      await renderMapCanvas(OVERLAPPING_SERIES);
      clickMap("sparta", "athens");

      act(() => getChildProps(SeriesCandidateOverlay).onSelect(seriesId));

      expect(childOfType(SeriesCandidateOverlay)).toBeNull();
      expect(overlaysProps().detail?.series.id).toBe(seriesId);
    },
  );
});

describe("MapCanvas（代表点へのホバー）", () => {
  /** 地図を描画してから時間を止め、マウスを `seriesIds` の代表点へホバーして、ツールチップが出るまで待つ。 */
  async function renderAndHover(...seriesIds: string[]): Promise<void> {
    // 描画の完了を待つ act は実時間の待ちを使うので、時間を止めるのは描画の後にする。
    await renderMapCanvas(OVERLAPPING_SERIES);
    vi.useFakeTimers();
    act(() => lastProps().onMouseMove?.(mouseEventOn(...seriesIds)));
    act(() => vi.advanceTimersByTime(TOOLTIP_SHOW_DELAY_MS));
  }

  it("マウスを代表点にホバーすると、上をヘッダーの高さだけ空けてそのシリーズのツールチップを出し、選択は変えない", async () => {
    await renderAndHover("sparta");

    const { series, clearance } = getChildProps(SeriesTooltipOverlay);

    expect(series).toEqual([SPARTA]);
    expect(clearance.top).toBe(HEADER_HEIGHT_PX);
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("ツールチップが出た後に離すと、すぐに消す", async () => {
    await renderAndHover("sparta");

    act(() => lastProps().onMouseLeave?.(mouseEventOn()));

    expect(childOfType(SeriesTooltipOverlay)).toBeNull();
  });

  it("候補の一覧が開いている間はツールチップを出さず、横断テーマのモードに入ると、候補の一覧もツールチップも閉じる", async () => {
    await renderAndHover("sparta", "athens");

    clickMap("sparta", "athens");

    expect(childOfType(SeriesCandidateOverlay)).not.toBeNull();
    expect(childOfType(SeriesTooltipOverlay)).toBeNull();

    act(() => overlaysProps().onCrossThemeOpenChange(true));

    expect(childOfType(SeriesCandidateOverlay)).toBeNull();
    expect(childOfType(SeriesTooltipOverlay)).toBeNull();
  });
});

describe("MapCanvas（URL のクエリ文字列）", () => {
  it("URL のシリーズで開くと、そのシリーズを詳細カードへ渡し、代表点を一覧パネルと詳細カードの間の領域の中央に置いて地図を描き始め、地図を移さず、選択の動きも始めない", async () => {
    window.history.replaceState(null, "", "/?series=sparta");
    await renderMapCanvas();

    expect(overlaysProps().detail?.series).toBe(SPARTA);
    expect(lastProps().initialViewState).toMatchObject({
      longitude: SPARTA_COORDINATES[0],
      latitude: SPARTA_COORDINATES[1],
      padding: PADDING_BETWEEN_PANEL_AND_CARD,
    });
    expect(easeTo).not.toHaveBeenCalled();
    expect(getChildProps(SelectionParticles).change).toBeNull();
  });

  it("ブラウザの戻るで URL がシリーズを指すと、一覧から選んだときと同じくその代表点へ地図の中心を移す", async () => {
    await renderMapCanvas();

    act(() => {
      window.history.replaceState(null, "", "/?series=sparta");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    expect(overlaysProps().detail?.series).toBe(SPARTA);
    expect(easeTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: SPARTA_COORDINATES }),
    );
  });
});

describe("MapCanvas（横断テーマのモード）", () => {
  /** 地図の操作を止めるために `MapCanvas` が地図へ渡すハンドラの props を、すべて `isEnabled` にしたもの。 */
  function toMapHandlers(isEnabled: boolean) {
    return {
      dragPan: isEnabled,
      scrollZoom: isEnabled,
      boxZoom: isEnabled,
      doubleClickZoom: isEnabled,
      touchZoomRotate: isEnabled,
      keyboard: isEnabled,
    };
  }

  /** デスクトップの幅の一覧パネルのタブで、横断テーマを開くか（`isOpen`）を選ぶ。 */
  function pressPanelModeTab(isOpen: boolean): void {
    act(() => overlaysProps().onCrossThemeOpenChange(isOpen));
  }

  it("タブでモードに入ると、一覧パネルに位置なしのシリーズとそのタグを並べさせ、地図を淡くする層を置いて点を消す", async () => {
    await renderMapCanvas();

    expect(overlaysProps().list.isCrossThemeOpen).toBe(false);
    expect(hasChildWithData("data-cross-theme-veil")).toBe(false);

    pressPanelModeTab(true);

    expect(overlaysProps().list).toMatchObject({
      isCrossThemeOpen: true,
      crossThemeSeries: [OKANE],
      tags: getPanelTags([OKANE], []),
    });
    expect(hasChildWithData("data-cross-theme-veil")).toBe(true);
    expect(seriesLayersProps().loci.features).toEqual([]);
  });

  it("モードの間だけ、地図の操作のハンドラをすべて止め、地図の点を押しても選択しない", async () => {
    await renderMapCanvas();

    expect(lastProps()).toMatchObject(toMapHandlers(true));

    pressPanelModeTab(true);
    clickMap("sparta");

    expect(lastProps()).toMatchObject({
      ...toMapHandlers(false),
      dragRotate: false,
    });
    expect(seriesLayersProps().selectedSeries).toBeNull();
  });

  it("タグの列は閉じた状態から始まり、開いたままモードに出入りしても開いたままにする", async () => {
    await renderMapCanvas();
    expect(overlaysProps().list.isTagFilterOpen).toBe(false);

    act(() => overlaysProps().list.onTagFilterOpenChange(true));

    for (const isOpen of [true, false]) {
      pressPanelModeTab(isOpen);
      expect(overlaysProps().list.isTagFilterOpen).toBe(true);
    }
  });

  it("モードの一覧でシリーズを選んでも、地図のタブには選択が無いときの地図のシリーズの件数を渡す", async () => {
    await renderMapCanvas();
    moveEraSlider(0.3);

    const countBeforeMode = overlaysProps().list.seriesOnMap.length;

    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");

    expect(overlaysProps().list.seriesOnMap).toHaveLength(countBeforeMode);
    expect(countBeforeMode).toBeGreaterThan(0);
  });

  it("「地図のシリーズ」のタブでモードから出ると、横断テーマの選択を外し、地図の点・地図の操作を戻す", async () => {
    await renderMapCanvas();
    pressPanelModeTab(true);
    selectFromPanel("okane-no-rekishi");
    pressPanelModeTab(false);

    expect(seriesLayersProps().selectedSeries).toBeNull();
    expect(overlaysProps().list.isCrossThemeOpen).toBe(false);
    expect(hasChildWithData("data-cross-theme-veil")).toBe(false);
    expect(seriesLayersProps().loci.features).not.toEqual([]);
    expect(lastProps()).toMatchObject(toMapHandlers(true));
  });
});
