"use client";

/**
 * 中身が無くなったとき、最後の中身を縮めて消す動きの間だけ描き続ける枠の部品を置く。
 * 例: 選択が外れて詳細カードが無くなると、直前まで出していたカードを縮めてから取り除く。
 *
 * 現れる動きは持たず、中身の部品が持つ。
 * 縮む先の角は、置く側が `className` の `origin-*` で決める。
 */

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

type LeaveMotionBoxProps = {
  className: string;
  /** 出す中身が無ければ null。 */
  children: ReactNode | null;
};

/**
 * `children` を枠で囲んで描き、`children` が null に変わると、縮めて消してから枠ごと取り除く。
 * 消える途中の中身は、操作と読み上げから外す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では、すぐに取り除く。
 */
export default function LeaveMotionBox({
  className,
  children,
}: LeaveMotionBoxProps) {
  const isShown = children !== null;
  const [wasShown, setWasShown] = useState(isShown);
  const [isLeaving, setIsLeaving] = useState(false);
  const lastChildren = useRef(children);

  useLayoutEffect(() => {
    if (children !== null) {
      lastChildren.current = children;
    }
  });

  if (isShown !== wasShown) {
    setWasShown(isShown);
    setIsLeaving(!isShown && !readReducedMotion());
  }

  if (!isShown && !isLeaving) {
    return null;
  }

  return (
    <div
      inert={!isShown}
      // 中身の要素の動きの終わりも枠へ伝わるので、枠そのものの動きの終わりだけを受ける。
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          setIsLeaving(false);
        }
      }}
      className={`${className} ${isShown ? "" : "animate-sheet-collapse"}`}
    >
      {children ?? lastChildren.current}
    </div>
  );
}
