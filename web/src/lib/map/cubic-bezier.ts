/**
 * CSS の `cubic-bezier()` と同じ進み方をするイージングの関数を、4 つの制御点から作る関数を置く。
 *
 * MapLibre の paint とカメラの移動は CSS のイージングの文字列を読めないので、同じ曲線を関数として渡す。
 */

/** CSS の `cubic-bezier()` に渡す 4 つの制御点（x1・y1・x2・y2）。 */
export type CubicBezierPoints = readonly [number, number, number, number];

/** CSS の `ease` の制御点で、MapLibre のカメラの移動の既定のイージングと同じ曲線。 */
export const EASE: CubicBezierPoints = [0.25, 0.1, 0.25, 1];

/**
 * 制御点（`points`）の 3 次ベジェ曲線で、進み具合（0 以上 1 以下）を写す関数を返す。
 * CSS の `cubic-bezier()` と同じく、曲線の x が進み具合になる点の y を返す。
 */
export function getCubicBezier([x1, y1, x2, y2]: CubicBezierPoints): (
  progress: number,
) => number {
  const bezier = (t: number, p1: number, p2: number) =>
    3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3;

  return (progress) => {
    let low = 0;
    let high = 1;

    for (let i = 0; i < 30; i += 1) {
      const middle = (low + high) / 2;

      if (bezier(middle, x1, x2) < progress) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return bezier((low + high) / 2, y1, y2);
  };
}
