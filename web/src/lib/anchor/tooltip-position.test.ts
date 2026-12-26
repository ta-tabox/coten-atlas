import { describe, expect, it } from "vitest";
import {
  getTooltipLeft,
  getTooltipTop,
  TOOLTIP_MARGIN_PX,
} from "@/lib/anchor/tooltip-position";

/** 左右に隠れる幅の無い、幅 390px の画面。 */
const PHONE = { start: 0, end: 390 };

describe("getTooltipLeft", () => {
  it("左右の端がパネルに隠れるとき、隠れない範囲の内側へずらす", () => {
    const range = { start: 304, end: 912 };

    expect(getTooltipLeft(310, 100, range)).toBe(304 + TOOLTIP_MARGIN_PX);
    expect(getTooltipLeft(900, 100, range)).toBe(912 - 100 - TOOLTIP_MARGIN_PX);
  });

  it("画面に収まるとき、指す点の水平の中央に置く", () => {
    expect(getTooltipLeft(200, 100, PHONE)).toBe(150);
  });

  it("左の端からはみ出すとき、左の余白の位置へずらす", () => {
    expect(getTooltipLeft(20, 100, PHONE)).toBe(TOOLTIP_MARGIN_PX);
  });

  it("右の端からはみ出すとき、右の余白の内側へずらす", () => {
    expect(getTooltipLeft(380, 100, PHONE)).toBe(390 - 100 - TOOLTIP_MARGIN_PX);
  });

  it("幅が画面に収まらないとき、左の余白の位置に置く", () => {
    expect(getTooltipLeft(100, 400, PHONE)).toBe(TOOLTIP_MARGIN_PX);
  });
});

describe("getTooltipTop", () => {
  it("上に収まるとき、指す点から間隔と高さだけ上へ置く", () => {
    expect(
      getTooltipTop({
        pointY: 300,
        tooltipHeight: 40,
        gap: 12,
        clearance: { top: 56 },
        viewportHeight: 800,
      }),
    ).toBe(248);
  });

  it("上端が使えない高さに食い込むとき、指す点から間隔だけ下へ置く", () => {
    expect(
      getTooltipTop({
        pointY: 80,
        tooltipHeight: 40,
        gap: 12,
        clearance: { top: 56 },
        viewportHeight: 800,
      }),
    ).toBe(92);
  });

  it("上端がちょうど使えない高さに接するときは、上に置く", () => {
    expect(
      getTooltipTop({
        pointY: 108,
        tooltipHeight: 40,
        gap: 12,
        clearance: { top: 56 },
        viewportHeight: 800,
      }),
    ).toBe(56);
  });

  it("上にも下にも収まらないとき、広い方の上へ置く", () => {
    // 上に使える高さは 120 - 12 - 56 = 52px、下は 150 - (120 + 12) = 18px で、どちらにも 60px が入らない。
    expect(
      getTooltipTop({
        pointY: 120,
        tooltipHeight: 60,
        gap: 12,
        clearance: { top: 56 },
        viewportHeight: 150,
      }),
    ).toBe(48);
  });
});
