/**
 * 地図に重ねる要素が指す代表点の、画面上の位置を取り直す関数を置く。
 * 地図が動くと同じ経度と緯度でも画面上の位置が変わるので、地図が動くたびに、保持している状態の位置を今の位置へ置き換えるために呼ぶ。
 * React の更新関数（`setState` に渡す関数）の中で、前の状態を渡して呼ぶ。
 * 呼ぶ時機と、要素を出す・閉じる判断は持たず、各フックが持つ。
 */

import type { MapRef } from "react-map-gl/maplibre";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/**
 * 地図に重ねる要素（候補の一覧・ツールチップ）が指す代表点の、経度と緯度と画面上の位置。
 * `coordinates` は代表点の経度と緯度で、地図が動いても変わらない。
 * `anchor` は `coordinates` を地図の現在の表示で画面上の位置（地図の表示領域の左上を原点とする px）にした値で、地図が動くたびに古くなる。
 * `use-overlap-candidates.ts` の `OverlapState` と `use-hover-tooltip.ts` の `HoverState` が、この形を含む。
 */
type OverlayPoint = {
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/**
 * `overlayPoint` の経度と緯度を地図の現在の表示で画面上の位置にし、`anchor` だけを差し替えた状態を返す。
 * React の更新関数は前の状態を入力にするので、`overlayPoint` は書き換えず、新しい値を返す。
 */
export function withProjectedAnchor<T extends OverlayPoint>(
  overlayPoint: T,
  map: Pick<MapRef, "project">,
): T {
  const { x, y } = map.project(overlayPoint.coordinates);

  return { ...overlayPoint, anchor: { x, y } };
}
