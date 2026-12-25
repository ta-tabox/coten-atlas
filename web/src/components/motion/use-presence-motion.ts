"use client";

/**
 * 枠を出すかの値が変わったとき、角から広がって現れる動きと、同じ角へ縮んで消える動きを付けるフックを置く。
 * 例: 一覧パネルの閉じるボタンを押すと、開閉の値はすぐに閉じた側へ変わり、枠は縮み終えてから「シリーズ一覧を開く」のボタンに替わる。
 *
 * 出すかの値だけを見るので、ボタン・モードの切り替え・ブラウザの戻るのどれで値が変わっても、同じ動きになる。
 * 動きの形と時間は `globals.css` の `--animate-sheet-expand`・`--animate-sheet-collapse` が持つ。
 * 返す値をすべて同じ枠に付けないと閉じた枠が残るので、画面の部品はこのフックを直に使わず、`CollapsiblePanel` か `PresenceMotionBox` で囲む。
 * 広がる元の角（`origin-*`）と、消えた後に何を置くかは、使う部品が持つ。
 */

import { type AnimationEvent, useState } from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

/** 動きごとの、枠に付けるクラス名。 */
const MOTION_CLASS_NAMES = {
  still: "",
  entering: "animate-sheet-expand",
  leaving: "animate-sheet-collapse",
} as const;

type PresenceMotion = {
  /**
   * 枠を描くか。
   * 出さないと決めた後も、消える動きが終わるまでは true になる。
   */
  isPresent: boolean;
  motionClassName: string;
  /**
   * 枠の要素に渡す props。
   * 消える途中の枠を操作と読み上げから外し、動きの終わりを受ける。
   */
  motionProps: {
    inert: boolean;
    onAnimationEnd: (event: AnimationEvent<HTMLElement>) => void;
  };
};

/**
 * 出すか（`isShown`）の変化から、枠を描くかと、枠に付ける動きを返す。
 * 最初の描画と、動きを減らす設定（`prefers-reduced-motion`）の端末では動かさない。
 */
export function usePresenceMotion(isShown: boolean): PresenceMotion {
  const [wasShown, setWasShown] = useState(isShown);
  const [motion, setMotion] =
    useState<keyof typeof MOTION_CLASS_NAMES>("still");

  if (isShown !== wasShown) {
    const nextMotion = isShown ? "entering" : "leaving";

    setWasShown(isShown);
    setMotion(readReducedMotion() ? "still" : nextMotion);
  }

  const isLeaving = motion === "leaving";

  return {
    isPresent: isShown || isLeaving,
    motionClassName: MOTION_CLASS_NAMES[motion],
    motionProps: {
      inert: isLeaving,
      onAnimationEnd: (event) => {
        // 枠の中の要素の動きの終わりも枠へ伝わるので、枠そのものの動きの終わりだけを受ける。
        if (event.target === event.currentTarget) {
          setMotion("still");
        }
      },
    },
  };
}
