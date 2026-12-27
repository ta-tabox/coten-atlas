"use client";

/**
 * 中身が替わるとき、前の中身を薄くしながら、同じ位置に次の中身を濃くして重ねる部品を置く。
 * 例: 年表の目盛りの年が「1869 1900」から「1712 1740」へ替わる間、両方を重ねて描き、文字がなだらかに入れ替わって見える。
 * 置く場所と大きさは持たず、`position` を持つ親の全体に重ねる。
 * 動きの形と時間は `globals.css` の `--animate-cross-fade-in`・`--animate-cross-fade-out` が持つ。
 */

import { type ReactNode, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

type CrossFadeProps = {
  /**
   * 中身を見分ける値で、変わると前の中身から入れ替える。
   * 前の中身は、この値が最後に変わったときの `children` で描くので、`children` を決める値をすべて含める。
   */
  swapKey: string;
  /** 重ねる中身の並べ方を決める Tailwind のクラス。 */
  className?: string;
  children: ReactNode;
};

/**
 * `children` を描き、`swapKey` が変わると、前の中身が消えるまで両方を重ねて描く。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では、すぐに替える。
 */
export default function CrossFade({
  swapKey,
  className = "",
  children,
}: CrossFadeProps) {
  const [current, setCurrent] = useState({ key: swapKey, children });
  const [previous, setPrevious] = useState<typeof current | null>(null);

  if (swapKey !== current.key) {
    setPrevious(readReducedMotion() ? null : current);
    setCurrent({ key: swapKey, children });
  }

  return (
    <>
      {previous !== null && (
        <div
          key={previous.key}
          onAnimationEnd={(event) => {
            // 中身の要素の動きの終わりも伝わるので、消える動きそのものの終わりだけを受ける。
            if (event.target === event.currentTarget) {
              setPrevious(null);
            }
          }}
          className={`absolute inset-0 animate-cross-fade-out ${className}`}
        >
          {previous.children}
        </div>
      )}
      <div
        key={swapKey}
        className={`absolute inset-0 ${previous === null ? "" : "animate-cross-fade-in"} ${className}`}
      >
        {children}
      </div>
    </>
  );
}
