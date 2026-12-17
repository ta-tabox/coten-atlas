/**
 * 視野の余白が、デスクトップの幅では一覧パネルと詳細カードの開閉から、スマホの幅ではヘッダーとシートの高さから決まることを検証する。
 * 余白を地図へ渡す時機と代表点への移動は、`MapCanvas.test.tsx` が地図の `easeTo` の呼び出しで検証する。
 */

import { describe, expect, it } from "vitest";
import { getViewPadding } from "@/components/map/use-map-viewport";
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
