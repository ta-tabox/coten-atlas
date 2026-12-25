/**
 * 画面の一点を指す枠（ツールチップ・候補の一覧の吹き出し）を、指す点の上下どちらに置くかを決める関数を置く。
 * 指す点は、地図の代表点か、画面の要素の中央である。
 * 水平位置と、選んだ側での枠の位置の計算は持たず、`tooltip-position.ts` と `@/lib/map/candidate-card` が持つ。
 */

export type AnchorSide = "above" | "below";

/** 枠を置いてよい水平の範囲の、左端と右端の位置（px）。 */
export type HorizontalRange = { start: number; end: number };

type AnchorSideArgs = {
  /** 指す点の垂直位置（px）。 */
  pointY: number;
  /** 枠の内容の高さ（px）。 */
  height: number;
  /** 指す点と枠の間隔（px）。 */
  gap: number;
  /** 画面の上端から、ヘッダーに隠れて使えない高さ（px）。 */
  topClearance: number;
  /** 画面の下端から、シートに隠れて使えない高さ（px）。 */
  bottomClearance: number;
  viewportHeight: number;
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
 * 使える範囲は、上端が `topClearance`、下端が画面の下端から `bottomClearance` を除いた位置である。
 */
export function getAnchorSide({
  pointY,
  height,
  gap,
  topClearance,
  bottomClearance,
  viewportHeight,
}: AnchorSideArgs): AnchorSideResult {
  const spaceAbove = Math.max(0, pointY - gap - topClearance);
  const spaceBelow = Math.max(
    0,
    viewportHeight - bottomClearance - (pointY + gap),
  );
  const side =
    height <= spaceAbove || spaceAbove >= spaceBelow ? "above" : "below";

  return { side, space: side === "above" ? spaceAbove : spaceBelow };
}
