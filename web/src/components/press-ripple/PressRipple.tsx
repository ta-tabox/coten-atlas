/**
 * 押した要素の中に、押した位置から広がって薄れる波を描く部品を置く。
 * 波の中心は持たず、`@/components/press-ripple/use-press-ripple` が保持する。
 *
 * 波の色は、どの地の色の上でも要素の色と揃うよう、押した要素の文字の色を薄めて使う。
 * 押した要素の外へ広げた押せる範囲や中身を切らないよう、波は押した要素でなく、同じ角の丸みの専用の枠で切り取る。
 * 枠は `absolute` なので、押した要素に `relative` が要る。
 */

import type { RippleOrigin } from "@/components/press-ripple/ripple-origin";

type PressRippleProps = {
  /** 押した要素の左上からの波の中心で、null なら何も描かない。 */
  origin: RippleOrigin | null;
  /** 波が広がり終えたときに呼ぶ。 */
  onEnd: () => void;
  /** true なら、波を押した要素の中身の後ろに描く。 */
  isBehindContent?: boolean;
};

/** `origin` を中心に、`--animate-ripple` の時間をかけて広がり、薄れて消える円を描く。 */
export default function PressRipple({
  origin,
  onEnd,
  isBehindContent = false,
}: PressRippleProps) {
  if (origin === null) {
    return null;
  }

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${isBehindContent ? "-z-10" : ""}`}
    >
      <span
        data-press-ripple
        style={{ left: origin.x, top: origin.y }}
        onAnimationEnd={onEnd}
        className="absolute size-[40rem] animate-ripple rounded-full bg-current/18"
      />
    </span>
  );
}
