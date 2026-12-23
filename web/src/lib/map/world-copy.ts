/**
 * 経度方向に繰り返して描く地図で、同じ地点のどの世界のコピーを指すかを決める関数を置く。
 * 地図の地物とデータの経度は -180〜180 の値なので、そのまま画面の位置にすると、隣のコピーに見えている地点が画面の外を指す。
 */

/**
 * `coordinates`（経度と緯度）の経度を 360 度の整数倍だけずらし、`referenceLongitude` に最も近いコピーの座標にして返す。
 */
export function toNearestWorldCopy(
  coordinates: [number, number],
  referenceLongitude: number,
): [number, number] {
  const [longitude, latitude] = coordinates;
  const turns = Math.round((referenceLongitude - longitude) / 360);

  return [longitude + turns * 360, latitude];
}
