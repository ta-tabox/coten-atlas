/**
 * 地図に重なる上端のヘッダー・左の一覧パネル・右の詳細カードの寸法と、パネルを開いたままにする画面の幅の定数を置く。
 *
 * ヘッダー・パネル・カードの置き場所と寸法の CSS は `DesktopMapOverlays`・`SiteHeader`・`SeriesPanel`・`SeriesDetailCard` が持ち、`panel-layout.ts` の定数は、地図の視野をずらす幅をその CSS に揃えるために使う。
 */

/**
 * 上端のヘッダーの高さ（px）。
 * スマホの幅で、MapLibre の `padding.top` に渡し、選んだ代表点をヘッダーとシートの間の中央へ寄せる。
 *
 * `globals.css` のトークン `--spacing-header`（3.5rem）の、ルートの文字の大きさが 16px のときの値になる。
 * 一致は `tests/e2e/series-panel/panel-clearance.spec.ts` が見る。
 */
export const HEADER_HEIGHT_PX = 56;

/**
 * デスクトップの幅で、一覧パネルの右端までの画面の左端からの距離（px）。
 * 一覧パネルが開いている間、MapLibre の `padding.left` に渡し、点を描く範囲を一覧パネルの右側に限る。
 *
 * `DesktopMapOverlays` が一覧パネルを置く位置（`left-4`）と `SeriesPanel` の幅（枠線を含めて 26rem）の和で、ルートの文字の大きさが 16px のときの値になる。
 * 一覧パネルを縮める狭い画面でも、差は点の位置がわずかにずれるだけなので、同じ値を使う。
 * 一致は `tests/e2e/series-panel/panel-clearance.spec.ts` が見る。
 */
export const PANEL_RIGHT_EDGE_PX = 432;

/**
 * デスクトップの幅で、詳細カードの左端までの画面の右端からの距離（px）。
 * 詳細カードが開いている間、MapLibre の `padding.right` に渡し、選んだ代表点を一覧パネルと詳細カードの間の中央へ寄せる。
 *
 * `DesktopMapOverlays` が詳細カードを置く位置（`right-4`）と `SeriesDetailCard` の幅（枠線を含めて 26rem）の和で、ルートの文字の大きさが 16px のときの値になる。
 * 詳細カードを縮める狭い画面でも、差は点の位置がわずかにずれるだけなので、同じ値を使う。
 * 一致は `tests/e2e/series-panel/panel-clearance.spec.ts` が見る。
 */
export const DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX = 432;

/**
 * デスクトップの幅とみなす画面の条件（Tailwind の `md`）。
 * この幅に満たない画面では、一覧パネルが開いていても地図の視野を動かさない。
 */
export const DESKTOP_MEDIA_QUERY = "(min-width: 48rem)";
