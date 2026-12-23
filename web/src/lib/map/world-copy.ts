/**
 * 地図に何か所も現れる同じ地点のうち、どれを指すかを経度で決める関数を置く。
 *
 * 地図は世界地図を横に繰り返して描くので、同じ地点が画面に何か所も現れ、経度が 360 度違う値がそれぞれを指す。
 * 地図の地物とデータの経度は -180〜180 の値なので、そのまま画面の位置にすると、見ている場所でなく画面の外を指すことがある。
 */

/**
 * `coordinates`（経度と緯度）の経度を 360 度の整数倍だけずらし、`referenceLongitude` に最も近い経度の座標にして返す。
 */
export function toNearestWorldCopy(
  coordinates: [number, number],
  referenceLongitude: number,
): [number, number] {
  const [longitude, latitude] = coordinates;
  const turns = Math.round((referenceLongitude - longitude) / 360);

  return [longitude + turns * 360, latitude];
}
