/**
 * 経度と緯度を、Web メルカトルの世界地図の上の位置（px）へ直す純関数を置く。
 */

import { WORLD_SIZE_AT_ZOOM_0_PX } from "@/lib/map/map-zoom";

/** 経度と緯度を、ズーム `zoom` の Web メルカトルの画面上の位置（px）へ直す。 */
export function toWorldPx(
  [longitude, latitude]: readonly [number, number],
  zoom: number,
): { x: number; y: number } {
  const worldSize = WORLD_SIZE_AT_ZOOM_0_PX * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);

  return {
    x: ((longitude + 180) / 360) * worldSize,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * worldSize,
  };
}
