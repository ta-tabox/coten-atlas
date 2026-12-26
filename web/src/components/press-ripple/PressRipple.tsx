/**
 * 押した要素の中に、押した位置から広がって薄れる波を描く部品を置く。
 * 波の中心を求めて保持するのは持たず、`@/components/press-ripple/use-press-ripple` が持つ。
 *
 * 波の色は、どの地の色の上でも要素の色と揃うよう、押した要素の文字の色を薄めて使う。
 * 波は押した要素からはみ出すので、`PressRippleButton` が押した要素に `relative` と `overflow-hidden` を付ける。
 */

import type { RippleOrigin } from "@/components/press-ripple/use-press-ripple";

type PressRippleProps = {
  /** 押した要素の左上からの波の中心で、null なら何も描かない。 */
  origin: RippleOrigin | null;
  /** 波が広がり終えたときに呼ぶ。 */
  onEnd: () => void;
};

/** `origin` を中心に、`--animate-ripple` の時間をかけて広がり、薄れて消える円を描く。 */
export default function PressRipple({ origin, onEnd }: PressRippleProps) {
  if (origin === null) {
    return null;
  }

  return (
    <span
      aria-hidden="true"
      data-press-ripple
      style={{ left: origin.x, top: origin.y }}
      onAnimationEnd={onEnd}
      className="pointer-events-none absolute size-[40rem] animate-ripple rounded-full bg-current/18"
    />
  );
}
