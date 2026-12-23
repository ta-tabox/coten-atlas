/**
 * タッチの入力で返った代表点とクラスターから、押した位置に最も近い 1 件を選ぶ関数を置く。
 * 事物をクラスターにまとめる距離は持たず、`@/lib/map/clusters` が持つ。
 */

/** 画面上の位置（px）。 */
export type ScreenPoint = { x: number; y: number };

/**
 * 地図が描いた feature 1 件（単独の代表点かクラスター）の、画面上の位置・経度と緯度・持つシリーズ。
 * 単独の代表点は 1 シリーズ、クラスターはまとめたシリーズ全部を持つ。
 * 経度は押した位置かマウスの位置に最も近い世界のコピーの値なので、-180〜180 の外になりうる。
 */
export type HitTarget = ScreenPoint & {
  seriesIds: string[];
  coordinates: [number, number];
};

/**
 * `targets` のうち、押した位置（`pressed`）に最も近い 1 件を返す。
 * `targets` が空なら null を返す。
 *
 * 距離が等しいときは、先に並んだ 1 件を返す。
 * `queryRenderedFeatures` は上のレイヤの feature を先に返すので、同じ位置に重なった選択中の点とクラスターは、見えている上の円が選ばれる。
 * 候補を選んだ 1 件が持つシリーズに限るのは、範囲に入ったクラスターの近くの単独の点が混ざらないようにするためである。
 */
export function getNearestTarget(
  pressed: ScreenPoint,
  targets: readonly HitTarget[],
): HitTarget | null {
  let nearest: HitTarget | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    const distance = Math.hypot(pressed.x - target.x, pressed.y - target.y);

    if (distance < nearestDistance) {
      nearest = target;
      nearestDistance = distance;
    }
  }

  return nearest;
}
