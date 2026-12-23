/**
 * 地図に重ねる要素が指す代表点の、画面上の位置を取り直す関数を置く。
 * 地図が動くと同じ経度と緯度でも画面上の位置が変わるので、地図が動くたびに、保持している状態の位置を今の位置へ置き換えるために呼ぶ。
 * React の更新関数（`setState` に渡す関数）の中で、前の状態を渡して呼ぶ。
 * 呼ぶ時機と、要素を出す・閉じる判断は持たず、呼ぶ部品とフックが持つ。
 */

import type { MapRef } from "react-map-gl/maplibre";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";

/**
 * 地図に重ねる要素（候補の一覧・ツールチップ・選択の粒）が指す代表点。
 * `use-overlap-candidates.ts` の `OverlapState` と `use-hover-tooltip.ts` の `HoverState` が、この形を含む。
 */
type OverlayPoint = {
  /**
   * 代表点の経度と緯度。
   * 同じ地点が画面に何か所も現れるので、経度は指している場所に合わせて 360 度の整数倍だけ変わり、-180〜180 の外にもなる。
   */
  coordinates: [number, number];
  /**
   * `coordinates` を画面上の位置（地図の表示領域の左上を原点とする px）にした値。
   * 地図が動くたびに古くなる。
   */
  anchor: ScreenPoint;
};

/**
 * `overlayPoint` の代表点を地図の現在の表示で画面上の位置にし、`anchor` と経度を差し替えた状態を返す。
 * 画面に何か所も現れる同じ地点のうち、直前の `anchor` に最も近いものを選ぶ。
 *
 * 地図の中心の経度は ±180 度をまたぐと 360 度飛ぶので、経度を固定すると、移動の途中で別の場所に現れている同じ地点を指す。
 * React の更新関数は前の状態を入力にするので、`overlayPoint` は書き換えず、新しい値を返す。
 */
export function withProjectedAnchor<T extends OverlayPoint>(
  overlayPoint: T,
  map: Pick<MapRef, "project">,
): T {
  const [longitude, latitude] = overlayPoint.coordinates;
  const copies = [longitude, longitude - 360, longitude + 360].map((copy) => {
    const coordinates: [number, number] = [copy, latitude];
    const { x, y } = map.project(coordinates);

    return { coordinates, anchor: { x, y } };
  });
  const distanceFromLast = (x: number) => Math.abs(x - overlayPoint.anchor.x);
  const nearest = copies.reduce((best, copy) =>
    distanceFromLast(copy.anchor.x) < distanceFromLast(best.anchor.x)
      ? copy
      : best,
  );

  return { ...overlayPoint, ...nearest };
}
