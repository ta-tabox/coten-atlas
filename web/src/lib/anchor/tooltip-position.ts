/**
 * ツールチップを、指す点（地図の代表点か、画面の要素の中央）の上か下に出すときの、左端と上端の位置を決める関数を置く。
 */

import {
  getAnchorSide,
  type HorizontalRange,
  type VerticalAnchorArgs,
} from "@/lib/anchor/anchor-side";
import type { EdgeClearance } from "@/lib/anchor/edge-clearance";

/** ツールチップと、置いてよい範囲の左右の端の間に残す幅（px）。 */
export const TOOLTIP_MARGIN_PX = 8;

/**
 * ツールチップの左端の位置（px）を、指す点の水平位置（`pointX`）・ツールチップの幅（`tooltipWidth`）・置いてよい水平の範囲（`range`）から求めて返す。
 * ツールチップは指す点の水平の中央に置き、範囲の端からはみ出すときだけ内側へずらす。
 *
 * 幅が範囲に収まらないときは、左端から余白を空けた位置を返す。
 */
export function getTooltipLeft(
  pointX: number,
  tooltipWidth: number,
  range: HorizontalRange,
): number {
  const maxLeft = range.end - tooltipWidth - TOOLTIP_MARGIN_PX;

  return Math.max(
    range.start + TOOLTIP_MARGIN_PX,
    Math.min(pointX - tooltipWidth / 2, maxLeft),
  );
}

type TooltipTopArgs = Omit<VerticalAnchorArgs, "clearance"> & {
  tooltipHeight: number;
  clearance: Pick<EdgeClearance, "top">;
};

/**
 * ツールチップの上端の位置（px）を求めて返す。
 * 上下の選び方は `getAnchorSide` に従い、画面の下端まで使えるものとして選ぶ。
 */
export function getTooltipTop({
  pointY,
  tooltipHeight,
  gap,
  clearance,
  viewportHeight,
}: TooltipTopArgs): number {
  const { side } = getAnchorSide({
    pointY,
    height: tooltipHeight,
    gap,
    clearance: { top: clearance.top, bottom: 0 },
    viewportHeight,
  });

  return side === "above" ? pointY - gap - tooltipHeight : pointY + gap;
}
