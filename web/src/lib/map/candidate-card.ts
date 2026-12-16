/**
 * 重なった代表点の候補の一覧の吹き出しが、代表点の上か下に出る位置を決める関数と、吹き出しの幅と高さの上限を置く。
 */

/** 候補の一覧の吹き出しの幅（px）。 */
export const CANDIDATE_CARD_WIDTH_PX = 288;

/**
 * 候補の一覧の高さの上限（px）。
 * 超える候補は一覧の中でスクロールする。
 */
export const CANDIDATE_LIST_MAX_HEIGHT_PX = 192;

/** 候補の一覧の吹き出しと画面の左右の端の間に残す幅（px）。 */
export const CANDIDATE_CARD_MARGIN_PX = 8;

/**
 * 枠の左端の位置（px）を、代表点の水平位置（`pointX`）と画面の幅（`viewportWidth`）から求めて返す。
 * 枠は代表点の水平の中央に置き、画面の端からはみ出すときだけ内側へずらす。
 *
 * 枠の矢印が、ずらした後も代表点を指せるように、矢印の位置は `pointX` から枠の左端を引いた値にする。
 */
export function getCandidateCardLeft(
  pointX: number,
  viewportWidth: number,
): number {
  const centered = pointX - CANDIDATE_CARD_WIDTH_PX / 2;
  const maxLeft =
    viewportWidth - CANDIDATE_CARD_WIDTH_PX - CANDIDATE_CARD_MARGIN_PX;

  return Math.max(CANDIDATE_CARD_MARGIN_PX, Math.min(centered, maxLeft));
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
  side: "above" | "below";
  /** 代表点の上に置くときは吹き出しの下辺、下に置くときは上辺の、垂直位置（px）。 */
  top: number;
  /** 一覧の高さの上限（px）。 */
  maxHeightPx: number;
};

/**
 * 吹き出しを代表点の上下どちらに置くかと、一覧の高さの上限を求めて返す。
 * 上に収まるなら上、上に収まらず下に収まるなら下に置く。
 * どちらにも収まらないなら、広い方へ置き、一覧の上限をその広さまで縮める。
 * 使える範囲は、上端が `topClearance`、下端が画面の下端から `bottomClearance` を除いた位置である。
 */
export function getCandidateCardPlacement({
  pointY,
  cardHeight,
  gap,
  topClearance,
  bottomClearance,
  viewportHeight,
}: CandidateCardPlacementArgs): CandidateCardPlacement {
  const spaceAbove = Math.max(0, pointY - gap - topClearance);
  const spaceBelow = Math.max(
    0,
    viewportHeight - bottomClearance - (pointY + gap),
  );
  const side =
    cardHeight <= spaceAbove || spaceAbove >= spaceBelow ? "above" : "below";
  const space = side === "above" ? spaceAbove : spaceBelow;

  return {
    side,
    top: side === "above" ? pointY - gap : pointY + gap,
    maxHeightPx: Math.min(CANDIDATE_LIST_MAX_HEIGHT_PX, space),
  };
}
