/**
 * 地図の上で、画面の各辺からほかの部品に隠れて使えない幅と高さの型を置く。
 */

/**
 * 画面の上端・右端・下端・左端から、ヘッダー・詳細カード・シート・一覧パネルに隠れて使えない幅と高さ（px）。
 * `MapCanvas` が求め、地図に重ねる吹き出しとツールチップの位置決めへ渡す。
 */
export type EdgeClearance = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};
