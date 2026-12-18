/**
 * 視野の余白が、デスクトップの幅では一覧パネルと詳細カードの開閉から、スマホの幅ではヘッダーとシートの高さから決まることを検証する。
 * 余白を地図へ渡すのを止めている間（`isPaddingLocked`）の振る舞いは、フックを描いて地図の `easeTo` の呼び出しで検証する。
 * 余白を地図へ渡す時機と代表点への移動は、`MapCanvas.test.tsx` が地図の `easeTo` の呼び出しで検証する。
 */

import { renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { describe, expect, it, vi } from "vitest";
import {
  getViewPadding,
  useMapViewport,
} from "@/components/map/use-map-viewport";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";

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

describe("useMapViewport", () => {
  /** `easeTo` だけを持つ地図を入れた ref を返す。 */
  function mapRefWith(easeTo: () => void): { current: MapRef } {
    return { current: { easeTo } as unknown as MapRef };
  }

  it("isPaddingLocked が true の間は、詳細カードを開いても余白を地図へ渡さず、false に戻すとその時点の余白を渡す", () => {
    const easeTo = vi.fn();
    const mapRef = mapRefWith(easeTo);
    const { rerender } = renderHook(
      (props: { isDetailCardOpen: boolean; isPaddingLocked: boolean }) =>
        useMapViewport({
          mapRef,
          isDesktop: true,
          isPanelOpen: true,
          sheetTargetHeightPx: 0,
          ...props,
        }),
      { initialProps: { isDetailCardOpen: false, isPaddingLocked: true } },
    );

    rerender({ isDetailCardOpen: true, isPaddingLocked: true });

    expect(easeTo).not.toHaveBeenCalled();

    rerender({ isDetailCardOpen: true, isPaddingLocked: false });

    expect(easeTo).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        padding: expect.objectContaining({
          right: DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
        }),
      }),
    );
  });
});
