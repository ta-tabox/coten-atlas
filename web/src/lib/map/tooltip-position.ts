/**
 * 代表点の上か下に出すツールチップの左端と上端の位置を決める関数を置く。
 */

import { getAnchorSide } from "@/lib/map/anchor-side";

/** ツールチップと画面の左右の端の間に残す幅（px）。 */
export const TOOLTIP_MARGIN_PX = 8;

/**
 * ツールチップの左端の位置（px）を、代表点の水平位置（`pointX`）・ツールチップの幅（`tooltipWidth`）・画面の幅（`viewportWidth`）から求めて返す。
 * ツールチップは代表点の水平の中央に置き、画面の端からはみ出すときだけ内側へずらす。
 *
 * 幅が画面に収まらないときは、左の余白の位置を返す。
 */
export function getTooltipLeft(
  pointX: number,
  tooltipWidth: number,
  viewportWidth: number,
): number {
  const maxLeft = viewportWidth - tooltipWidth - TOOLTIP_MARGIN_PX;

  return Math.max(
    TOOLTIP_MARGIN_PX,
    Math.min(pointX - tooltipWidth / 2, maxLeft),
  );
}

type TooltipTopArgs = {
  /** 代表点の垂直位置（px）。 */
  pointY: number;
  tooltipHeight: number;
  /** 代表点とツールチップの間隔（px）。 */
  gap: number;
  /** 画面の上端から、ヘッダーに隠れて使えない高さ（px）。 */
  topClearance: number;
  viewportHeight: number;
};

/**
 * ツールチップの上端の位置（px）を求めて返す。
 * 上下の選び方は `getAnchorSide` に従い、画面の下端まで使えるものとして選ぶ。
 */
export function getTooltipTop({
  pointY,
  tooltipHeight,
  gap,
  topClearance,
  viewportHeight,
}: TooltipTopArgs): number {
  const { side } = getAnchorSide({
    pointY,
    height: tooltipHeight,
    gap,
    topClearance,
    bottomClearance: 0,
    viewportHeight,
  });

  return side === "above" ? pointY - gap - tooltipHeight : pointY + gap;
}
