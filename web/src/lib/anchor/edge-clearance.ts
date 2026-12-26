/**
 * 画面の各辺から、ほかの部品に隠れて使えない幅と高さの型を置く。
 */

/**
 * 画面の上端・右端・下端・左端から、ほかの部品に隠れて使えない幅と高さ（px）。
 * 地図の画面では、`MapCanvas` がヘッダー・詳細カード・シート・一覧パネルの大きさから求め、地図に重ねる吹き出しとツールチップの位置決めへ渡す。
 */
export type EdgeClearance = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};
