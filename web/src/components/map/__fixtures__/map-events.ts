/**
 * 地図のマウスイベントを、イベントを受けるテストのために作る関数を置く。
 */

import type { MapLayerMouseEvent } from "react-map-gl/maplibre";

/**
 * 経度と緯度が (0, 0) で、画面の位置も (0, 0) のマウスイベントを、クリックとホバーの両方に使える形で作る。
 * `seriesIds` が 1 件なら単独の代表点、2 件以上ならまとめたクラスター、無ければ `Locus` の無い地点の上のイベントにする。
 * 渡す地図の `project` は座標をそのまま画面の位置にするものとし、代表点の座標も (0, 0) にして、押した位置との距離を 0 にする。
 */
export function mouseEventOn(...seriesIds: string[]): MapLayerMouseEvent {
  const feature = {
    properties:
      seriesIds.length === 1
        ? { seriesId: seriesIds[0] }
        : { seriesIds: JSON.stringify(seriesIds) },
    geometry: { type: "Point", coordinates: [0, 0] },
  };

  return {
    point: { x: 0, y: 0 },
    lngLat: { lng: 0, lat: 0 },
    features: seriesIds.length === 0 ? [] : [feature],
    originalEvent: { pointerType: "mouse" },
  } as unknown as MapLayerMouseEvent;
}
