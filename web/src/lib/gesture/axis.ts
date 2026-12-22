/**
 * 押したポインタが最初に動いた向きを、縦か横かに分ける純関数を置く。
 * 押した点から右へ 10px・下へ 3px 動いたら横、右へ 3px・下へ 10px 動いたら縦になる。
 *
 * シートのドラッグと era スライダーは同じ押下を別々に受けるので、両方がこの関数で判定し、同じ動きを一方は縦、もう一方は横と決めないようにする。
 * 座標は呼び出し側が DOM のイベントから読んで渡し、このモジュールは DOM を読まない。
 */

/** 押した位置からこの距離（px）を超えて動くまでは、向きを決めない。 */
export const POINTER_AXIS_SLOP_PX = 6;

/** 押したポインタが動いた向きで、`pending` は動いた距離が `POINTER_AXIS_SLOP_PX` 以内でまだ決まらないことを表す。 */
export type PointerAxis = "pending" | "horizontal" | "vertical";

/**
 * 押した点からの移動（`dx`・`dy`、px）が、縦・横・まだ決まらないのどれかを返す。
 * 縦と横に同じだけ動いたときは縦を返す。
 */
export function getPointerAxis({
  dx,
  dy,
}: {
  dx: number;
  dy: number;
}): PointerAxis {
  if (Math.max(Math.abs(dx), Math.abs(dy)) <= POINTER_AXIS_SLOP_PX) {
    return "pending";
  }

  return Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
}
