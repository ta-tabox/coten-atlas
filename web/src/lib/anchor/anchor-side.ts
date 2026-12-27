/**
 * 画面の一点を指す枠（ツールチップ・候補の一覧の吹き出し）を、指す点の上下どちらに置くかを決める関数を置く。
 * 指す点は、地図の代表点か、画面の要素の中央である。
 * 水平位置と、選んだ側での枠の位置の計算は持たず、`tooltip-position.ts` と `@/lib/map/candidate-card` が持つ。
 */

import type { EdgeClearance } from "@/lib/anchor/edge-clearance";

export type AnchorSide = "above" | "below";

/** 枠を置いてよい水平の範囲の、左端と右端の位置（px）。 */
export type HorizontalRange = { start: number; end: number };

/** 枠を指す点の垂直位置と、枠を置けない画面の上下の範囲で、枠を上下どちらに置くかを決める関数が受け取る。 */
export type VerticalAnchorArgs = {
  /** 指す点の垂直位置（px）。 */
  pointY: number;
  /** 指す点と枠の間隔（px）。 */
  gap: number;
  clearance: Pick<EdgeClearance, "top" | "bottom">;
  viewportHeight: number;
};

type AnchorSideArgs = VerticalAnchorArgs & {
  /** 枠の内容の高さ（px）。 */
  height: number;
};

type AnchorSideResult = {
  side: AnchorSide;
  /**
   * 選んだ側で枠に使える高さ（px）。
   * 0 を下回らない。
   */
  space: number;
};

/**
 * 枠を指す点の上下どちらに置くかと、その側で使える高さを求めて返す。
 * 上に収まるなら上、上に収まらず下に収まるなら下に置き、どちらにも収まらないなら広い方に置く。
 * 使える範囲は、上端が画面の上端から `clearance.top` を除いた位置、下端が画面の下端から `clearance.bottom` を除いた位置である。
 */
export function getAnchorSide({
  pointY,
  height,
  gap,
  clearance,
  viewportHeight,
}: AnchorSideArgs): AnchorSideResult {
  const spaceAbove = Math.max(0, pointY - gap - clearance.top);
  const spaceBelow = Math.max(
    0,
    viewportHeight - clearance.bottom - (pointY + gap),
  );
  const side =
    height <= spaceAbove || spaceAbove >= spaceBelow ? "above" : "below";

  return { side, space: side === "above" ? spaceAbove : spaceBelow };
}
