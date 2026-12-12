/**
 * 地図に重ねる要素が指す代表点の、画面上の位置を取り直す関数を置く。
 * 位置を取り直すタイミングと、要素を出す・閉じる判断は持たず、各フックが持つ。
 */

import type { MapRef } from "react-map-gl/maplibre";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/** 経度と緯度と、その画面上の位置を持つ、地図に重ねる要素の状態。 */
type AnchoredState = {
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/**
 * `state` の経度と緯度を地図の現在の表示で画面上の位置にし、`anchor` だけを差し替えた状態を返す。
 * React の更新関数は前の状態を入力にするので、`state` は書き換えず、新しい値を返す。
 */
export function withProjectedAnchor<T extends AnchoredState>(
  state: T,
  map: Pick<MapRef, "project">,
): T {
  const { x, y } = map.project(state.coordinates);

  return { ...state, anchor: { x, y } };
}
