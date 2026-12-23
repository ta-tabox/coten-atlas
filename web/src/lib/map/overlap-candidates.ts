/**
 * タッチの入力で返った代表点とクラスターから、押した位置に最も近い 1 件を選ぶ関数を置く。
 * 事物をクラスターにまとめる距離は持たず、`@/lib/map/clusters` が持つ。
 */

/** 画面上の位置（px）。 */
export type ScreenPoint = { x: number; y: number };

/** 地図が描いた feature 1 件（単独の代表点かクラスター）で、位置は画面上の位置である。 */
export type HitTarget = ScreenPoint & {
  /** 単独の代表点は 1 件、クラスターはまとめたシリーズ全部の id。 */
  seriesIds: string[];
  /**
   * 経度と緯度。
   * 経度は、何か所も現れる同じ地点のうち押した位置かマウスの位置のものを指すので、-180〜180 の外になりうる。
   */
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
