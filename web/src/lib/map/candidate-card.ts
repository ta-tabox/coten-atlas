/**
 * 重なった代表点の候補の一覧の吹き出しが、代表点の上か下に出る位置を決める関数と、吹き出しの幅と高さの上限を置く。
 */

import {
  type AnchorSide,
  getAnchorSide,
  type HorizontalRange,
} from "@/lib/anchor/anchor-side";

/** 候補の一覧の吹き出しの幅（px）。 */
export const CANDIDATE_CARD_WIDTH_PX = 288;

/**
 * 候補の一覧の高さの上限（px）。
 * 超える候補は一覧の中でスクロールする。
 */
export const CANDIDATE_LIST_MAX_HEIGHT_PX = 192;

/** 候補の一覧の吹き出しと、置いてよい範囲の左右の端の間に残す幅（px）。 */
export const CANDIDATE_CARD_MARGIN_PX = 8;

/**
 * 矢印の中心を枠の左右の端から離す距離の下限（px）。
 * 角の丸み（`--radius-box`）の上に矢印を出すと、矢印が枠から浮いて見える。
 */
const CANDIDATE_ARROW_INSET_PX = 26;

/**
 * 枠の左端の位置（px）を、代表点の水平位置（`pointX`）と、置いてよい水平の範囲（`range`）から求めて返す。
 * 枠は代表点の水平の中央に置き、範囲の端からはみ出すときだけ内側へずらす。
 *
 * 枠が範囲に収まらないときは、左端から余白を空けた位置を返す。
 */
export function getCandidateCardLeft(
  pointX: number,
  range: HorizontalRange,
): number {
  const centered = pointX - CANDIDATE_CARD_WIDTH_PX / 2;
  const maxLeft =
    range.end - CANDIDATE_CARD_WIDTH_PX - CANDIDATE_CARD_MARGIN_PX;

  return Math.max(
    range.start + CANDIDATE_CARD_MARGIN_PX,
    Math.min(centered, maxLeft),
  );
}

/**
 * 矢印の中心の、枠の左端からの位置（px）を、代表点の水平位置（`pointX`）と枠の左端の位置（`cardLeft`）から求めて返す。
 * 矢印は代表点を指し、代表点が枠の角より外にあるときは、角の内側で止める。
 */
export function getCandidateArrowLeft(
  pointX: number,
  cardLeft: number,
): number {
  return Math.max(
    CANDIDATE_ARROW_INSET_PX,
    Math.min(
      pointX - cardLeft,
      CANDIDATE_CARD_WIDTH_PX - CANDIDATE_ARROW_INSET_PX,
    ),
  );
}

type CandidateCardPlacementArgs = {
  /** 代表点の垂直位置（px）。 */
  pointY: number;
  /**
   * 吹き出しの内容の高さ（px）。
   * `CANDIDATE_LIST_MAX_HEIGHT_PX` を超える値は渡さない。
   */
  cardHeight: number;
  /** 代表点と吹き出しの間隔（px）。 */
  gap: number;
  /** 画面の上端から、ヘッダーに隠れて使えない高さ（px）。 */
  topClearance: number;
  /** 画面の下端から、シートに隠れて使えない高さ（px）。 */
  bottomClearance: number;
  viewportHeight: number;
};

type CandidateCardPlacement = {
  side: AnchorSide;
  /** 代表点の上に置くときは吹き出しの下辺、下に置くときは上辺の、垂直位置（px）。 */
  top: number;
  /** 一覧の高さの上限（px）。 */
  maxHeightPx: number;
};

/**
 * 吹き出しを代表点の上下どちらに置くかと、一覧の高さの上限を求めて返す。
 * 上下の選び方は `getAnchorSide` に従い、どちらにも収まらず広い方へ置いたときは、一覧の上限をその広さまで縮める。
 */
export function getCandidateCardPlacement({
  pointY,
  cardHeight,
  gap,
  topClearance,
  bottomClearance,
  viewportHeight,
}: CandidateCardPlacementArgs): CandidateCardPlacement {
  const { side, space } = getAnchorSide({
    pointY,
    height: cardHeight,
    gap,
    topClearance,
    bottomClearance,
    viewportHeight,
  });

  return {
    side,
    top: side === "above" ? pointY - gap : pointY + gap,
    maxHeightPx: Math.min(CANDIDATE_LIST_MAX_HEIGHT_PX, space),
  };
}
