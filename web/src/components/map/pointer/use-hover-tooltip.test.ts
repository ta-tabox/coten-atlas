/**
 * 地図の実物を使わず、`queryRenderedFeatures` と `project` だけを持つ偽の地図を `mapRef` に渡して、フックの振る舞いを見る。
 * 偽の地図の `project` は経度と緯度をそのまま画面の位置（px）にするので、テストは座標の値で画面上の位置を決められる。
 */

import { act, renderHook } from "@testing-library/react";
import type {
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OVERLAPPING_SERIES } from "@/components/map/__fixtures__/map-catalog";
import { useHoverTooltip } from "@/components/map/pointer/use-hover-tooltip";
import {
  resetTooltipDelay,
  TOOLTIP_SHOW_DELAY_MS,
  TOOLTIP_SKIP_WINDOW_MS,
} from "@/components/tooltip/use-tooltip-delay";

const queryRenderedFeatures = vi.fn();
/** 経度と緯度をそのまま画面の位置にする。 */
const project = vi.fn(([x, y]: [number, number]) => ({ x, y }));

/** 位置 (0, 0) にある、`seriesIds` のシリーズを持つ feature。 */
function featureOf(...seriesIds: string[]) {
  return {
    properties:
      seriesIds.length === 1
        ? { seriesId: seriesIds[0] }
        : { seriesIds: JSON.stringify(seriesIds) },
    geometry: { type: "Point", coordinates: [0, 0] },
  };
}

/** `pointerType` の入力で、位置 (0, 0) の `features` の上へ動いたイベントを作る。 */
function moveOver(
  features: ReturnType<typeof featureOf>[],
  pointerType = "mouse",
): MapLayerMouseEvent {
  return {
    point: { x: 0, y: 0 },
    lngLat: { lng: 0, lat: 0 },
    features,
    originalEvent: { pointerType },
  } as unknown as MapLayerMouseEvent;
}

/** 偽の地図を `mapRef` に持つフックを描画し、フックを操作する関数を返す。 */
function renderHoverHook() {
  const mapRef = {
    current: { queryRenderedFeatures, project } as unknown as MapRef,
  };
  const { result } = renderHook(() =>
    useHoverTooltip({ mapRef, seriesList: OVERLAPPING_SERIES }),
  );

  /** `seriesIds` の feature の上へマウスを動かし、渡さなければ feature の無い所へ動かす。 */
  function move(...seriesIds: string[]): void {
    const features = seriesIds.length === 0 ? [] : [featureOf(...seriesIds)];

    act(() => result.current.showTooltipAt(moveOver(features)));
  }

  /** `seriesIds` の feature へホバーし、ツールチップが出るまでの待ちを明けさせる。 */
  function hoverAndWait(...seriesIds: string[]): void {
    move(...seriesIds);
    wait(TOOLTIP_SHOW_DELAY_MS);
  }

  /** ツールチップが並べているシリーズの id を返し、ツールチップを出していなければ undefined を返す。 */
  function tooltipIds(): string[] | undefined {
    return result.current.view?.series.map(({ id }) => id);
  }

  return { result, move, hoverAndWait, tooltipIds };
}

/** `ms` ミリ秒だけ時間を進める。 */
function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

/** window に `pointerType` を持つポインターのイベントを送る。 */
function firePointer(
  type: "pointerdown" | "pointermove",
  pointerType: string,
): void {
  const event = new Event(type, { bubbles: true });

  Object.defineProperty(event, "pointerType", { value: pointerType });
  act(() => {
    window.dispatchEvent(event);
  });
}

describe("useHoverTooltip", () => {
  beforeEach(() => {
    resetTooltipDelay();
    queryRenderedFeatures.mockReset();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("マウスを代表点にホバーしても待ちが明けるまではツールチップを出さず、明けるとそのシリーズのツールチップを出す", () => {
    const { move, tooltipIds } = renderHoverHook();

    move("sparta");
    wait(TOOLTIP_SHOW_DELAY_MS - 1);

    expect(tooltipIds()).toBeUndefined();

    wait(1);

    expect(tooltipIds()).toEqual(["sparta"]);
  });

  it("同じ代表点の上でマウスが動き続けても、待ちを延ばさずツールチップを出す", () => {
    const { move, tooltipIds } = renderHoverHook();

    move("sparta");
    wait(TOOLTIP_SHOW_DELAY_MS - 100);
    move("sparta");
    wait(100);

    expect(tooltipIds()).toEqual(["sparta"]);
  });

  it("待ちが明ける前に代表点から離れると、ツールチップを出さない", () => {
    const { move, tooltipIds } = renderHoverHook();

    move("sparta");
    wait(TOOLTIP_SHOW_DELAY_MS - 1);
    move();
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(tooltipIds()).toBeUndefined();
  });

  it("ツールチップが出た後に `clear` を呼ぶと、すぐに消す", () => {
    const { result, hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta");
    act(() => result.current.clear());

    expect(tooltipIds()).toBeUndefined();
  });

  it("ツールチップが出ている間に別の代表点へ移ると、待たずにそのツールチップへ替える", () => {
    const { move, hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta");
    move("okane-no-rekishi");

    expect(tooltipIds()).toEqual(["okane-no-rekishi"]);
  });

  it("ツールチップが消えてから待たずに出せる時間の内に別の代表点へホバーすると、待たずに出す", () => {
    const { move, hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta");
    move();
    wait(TOOLTIP_SKIP_WINDOW_MS - 1);
    move("okane-no-rekishi");

    expect(tooltipIds()).toEqual(["okane-no-rekishi"]);
  });

  it("ツールチップが消えてから待たずに出せる時間を過ぎると、また待ってから出す", () => {
    const { move, hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta");
    move();
    wait(TOOLTIP_SKIP_WINDOW_MS);
    move("sparta");

    expect(tooltipIds()).toBeUndefined();
  });

  it("重なった代表点にホバーすると、重なったシリーズを全部ツールチップに並べる", () => {
    const { hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta", "athens");

    expect(tooltipIds()).toEqual(["sparta", "athens"]);
  });

  it("タッチの入力では、押した位置に代表点があってもツールチップを出さない", () => {
    const { result, tooltipIds } = renderHoverHook();

    queryRenderedFeatures.mockReturnValue([featureOf("sparta")]);
    act(() =>
      result.current.showTooltipAt(moveOver([featureOf("sparta")], "touch")),
    );
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(tooltipIds()).toBeUndefined();
  });

  it("タッチで押した後に続く、`pointerType` を持たないマウスイベントではツールチップを出さず、マウスを動かすと出す", () => {
    const { result, hoverAndWait, tooltipIds } = renderHoverHook();

    firePointer("pointerdown", "touch");
    act(() =>
      result.current.showTooltipAt({
        ...moveOver([featureOf("sparta")]),
        originalEvent: undefined,
      } as unknown as MapLayerMouseEvent),
    );
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(tooltipIds()).toBeUndefined();

    firePointer("pointermove", "mouse");
    hoverAndWait("sparta");

    expect(tooltipIds()).toEqual(["sparta"]);
  });

  it("利用者の操作で地図が動き始めるとツールチップを消し、コードからの移動では消さない", () => {
    const { result, hoverAndWait, tooltipIds } = renderHoverHook();

    hoverAndWait("sparta");
    act(() =>
      result.current.clearOnUserMove({
        originalEvent: undefined,
      } as ViewStateChangeEvent),
    );

    expect(tooltipIds()).toEqual(["sparta"]);

    act(() =>
      result.current.clearOnUserMove({
        originalEvent: new MouseEvent("mousedown"),
      } as ViewStateChangeEvent),
    );

    expect(tooltipIds()).toBeUndefined();
  });

  it("地図が動くと、ツールチップが指す位置を代表点の画面上の位置へ取り直す", () => {
    const { result, hoverAndWait } = renderHoverHook();

    hoverAndWait("sparta");
    project.mockReturnValueOnce({ x: 60, y: 80 });
    project.mockReturnValueOnce({ x: 460, y: 80 });
    project.mockReturnValueOnce({ x: -340, y: 80 });
    act(() => result.current.updateAnchor());

    expect(result.current.view?.anchor).toEqual({ x: 60, y: 80 });
  });
});
