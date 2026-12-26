/**
 * 視野の余白が、デスクトップの幅では一覧パネルと詳細カードの開閉から、スマホの幅ではヘッダーとシートの高さから決まることを検証する。
 * 代表点への移動は、移す先・渡す余白・動き始める時機をここで検証し、どの操作で移すかは `MapCanvas.test.tsx` が検証する。
 */

import { renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { describe, expect, it, vi } from "vitest";
import {
  getViewPadding,
  getVisibleCenter,
  useMapViewport,
  type ViewPadding,
} from "@/components/map/use-map-viewport";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

describe("getVisibleCenter", () => {
  it("4 辺の余白を除いた領域の中央を、地図の左上からの位置で返す", () => {
    expect(
      getVisibleCenter(
        { top: 50, left: 400, right: 200, bottom: 150 },
        { width: 1000, height: 800 },
      ),
    ).toEqual([600, 350]);
  });
});

describe("getViewPadding", () => {
  it("デスクトップの幅では、開いている一覧パネルと詳細カードの幅だけを左と右に取る", () => {
    expect(
      getViewPadding({
        isDesktop: true,
        isPanelOpen: true,
        isDetailCardOpen: false,
        sheetTargetHeightPx: 400,
      }),
    ).toEqual({ top: 0, left: PANEL_RIGHT_EDGE_PX, right: 0, bottom: 0 });
    expect(
      getViewPadding({
        isDesktop: true,
        isPanelOpen: false,
        isDetailCardOpen: true,
        sheetTargetHeightPx: 400,
      }),
    ).toEqual({
      top: 0,
      left: 0,
      right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
      bottom: 0,
    });
  });

  it("スマホの幅では、パネルとカードの開閉によらず、上にヘッダーの高さを、下にシートの高さを取る", () => {
    expect(
      getViewPadding({
        isDesktop: false,
        isPanelOpen: true,
        isDetailCardOpen: true,
        sheetTargetHeightPx: 400,
      }),
    ).toEqual({ top: HEADER_HEIGHT_PX, left: 0, right: 0, bottom: 400 });
  });
});

/** 動かした量（`offset`）と、余白・時間・イージング（`options`）を受ける、偽の地図の `panBy`。 */
type PanBy = (
  offset: [number, number],
  options: {
    padding: ViewPadding;
    duration: number;
    easing: (progress: number) => number;
  },
) => void;

/** デスクトップの幅で、一覧パネルだけを開いているときの視野の開き方。 */
const PANEL_OPEN = {
  isDesktop: true,
  isPanelOpen: true,
  isDetailCardOpen: false,
  sheetTargetHeightPx: 0,
};

/**
 * 中心の経度が `centerLongitude` で、経度と緯度をそのまま画面の位置（px）にする偽の地図を渡して、フックを描画する。
 * 視野の開き方は `inputs` で始め、`rerender` で変える。
 */
function renderViewport(centerLongitude = 0, inputs = PANEL_OPEN) {
  const panBy = vi.fn<PanBy>();
  const easeTo = vi.fn();
  const map = {
    getCenter: () => ({ lng: centerLongitude, lat: 0 }),
    project: (position: [number, number] | { lng: number; lat: number }) =>
      Array.isArray(position)
        ? { x: position[0], y: position[1] }
        : { x: position.lng, y: position.lat },
    panBy,
    easeTo,
  };
  const mapRef = { current: map as unknown as MapRef };
  const { result, rerender } = renderHook(
    (current: typeof PANEL_OPEN) => useMapViewport({ mapRef, ...current }),
    { initialProps: inputs },
  );

  return { result, rerender, panBy, easeTo };
}

describe("panToSelection", () => {
  it.each([
    {
      name: "押した地点が中心から 180 度より遠くても、押した地点へ移す",
      center: -60,
      pressed: 140,
      expected: [199, 35],
    },
    {
      name: "地図の点を押さずに選んだときは、中心に最も近い地点へ移す",
      center: -200,
      pressed: null,
      expected: [-21, 35],
    },
  ])("$name", ({ center, pressed, expected }) => {
    const { result, panBy } = renderViewport(center);

    result.current.panToSelection([139, 35], pressed);

    expect(panBy.mock.calls[0][0]).toEqual(expected);
  });

  it.each([
    {
      name: "一覧パネルを閉じていれば、選んだ後に開く詳細カードより左の領域",
      inputs: { ...PANEL_OPEN, isPanelOpen: false },
      padding: {
        top: 0,
        left: 0,
        right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
        bottom: 0,
      },
    },
    {
      name: "スマホの幅では、ヘッダーと、選んだ後に開く half の段のシートの間の領域",
      inputs: { ...PANEL_OPEN, isDesktop: false, sheetTargetHeightPx: 80 },
      padding: { top: HEADER_HEIGHT_PX, left: 0, right: 0, bottom: 400 },
    },
  ])("$name の中央へ移す", ({ inputs, padding }) => {
    vi.stubGlobal("innerHeight", 800);
    const { result, panBy } = renderViewport(0, inputs);

    result.current.panToSelection([22, 37], null);

    expect(panBy).toHaveBeenCalledOnce();
    expect(panBy.mock.calls[0][1].padding).toEqual(padding);
    vi.unstubAllGlobals();
  });

  it("選んだ点の芯の動きの時間だけ待ってから、代表点へ地図を移し始める", () => {
    const { result, panBy } = renderViewport();

    result.current.panToSelection([22, 37], null);

    const { duration, easing } = panBy.mock.calls[0][1];

    expect(easing(MOTION_TOKENS["duration-tap"] / duration)).toBe(0);
    expect(easing(1)).toBeCloseTo(1);
  });
});

describe("useMapViewport", () => {
  it.each([
    { name: "一覧パネル", changed: { isPanelOpen: false } },
    { name: "詳細カード", changed: { isDetailCardOpen: true } },
    {
      name: "シートの目標の高さ",
      changed: { isDesktop: false, sheetTargetHeightPx: 300 },
    },
  ])("$name の開き方が変わっても戻っても、地図を動かさない", ({ changed }) => {
    const { rerender, panBy, easeTo } = renderViewport();

    rerender({ ...PANEL_OPEN, ...changed });
    rerender(PANEL_OPEN);

    expect(panBy).not.toHaveBeenCalled();
    expect(easeTo).not.toHaveBeenCalled();
  });
});
