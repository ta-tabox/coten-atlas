"use client";

/**
 * 表示する中身が替わったときに、前の中身を薄くして消してから、次の中身を薄い色から現す枠の部品を置く。
 * どの中身を表示するかは持たず、`contentKey` で受け取る。
 *
 * 例: `contentKey` が `"on-map"` から `"cross-theme"` に替わると、前の中身を `--animate-fade-out` の間だけ描き続け、`animationend` で次の中身に入れ替えて `--animate-fade-in` で現す。
 * 動きの長さは CSS だけが持ち、`FadeSwap` は時間を数えない。
 */

import {
  type AnimationEvent,
  type ComponentProps,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

type FadeSwapProps = Omit<
  ComponentProps<"div">,
  "ref" | "inert" | "onAnimationEnd"
> & {
  /**
   * 中身を見分ける鍵で、値が変わったときだけ動かす。
   * null なら何も描かず、null から替わるときは待たずに次の中身を現す。
   */
  contentKey: string | null;
};

/** いま描いている中身。 */
type ShownContent = {
  key: string | null;
  children: ReactNode;
  /** ページを開いたときから在る中身は false で、現れる動きを付けない。 */
  hasFadeIn: boolean;
};

/**
 * `children` を `<div>` の中に描き、`contentKey` が変わると前の中身を消してから次の中身を現す。
 * 消える途中の中身は、`contentKey` が変わる直前の `children` のまま描き、操作と読み上げを受けない。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末と、非表示の祖先を持つ間は、動かさずに入れ替える。
 */
export default function FadeSwap({
  contentKey,
  children,
  className = "",
  ...frame
}: FadeSwapProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<ShownContent>({
    key: contentKey,
    children,
    hasFadeIn: false,
  });
  const isLeaving = shown.key !== null && shown.key !== contentKey;

  /** 描く中身を、いま渡されている `contentKey` と `children` にする。 */
  function showCurrent(): void {
    setShown({
      key: contentKey,
      children,
      hasFadeIn: shown.hasFadeIn || shown.key !== contentKey,
    });
  }

  if (!isLeaving && (shown.key !== contentKey || shown.children !== children)) {
    showCurrent();
  }

  // 前の中身が画面に出る前に入れ替えるので、`useEffect` でなく `useLayoutEffect` で走らせる。
  // 非表示の祖先を持つ間は動きが始まらず `animationend` が来ないので、待つと、表示に戻ったときに前の中身が見える。
  useLayoutEffect(() => {
    // jsdom の要素は `checkVisibility` を持たない。
    const isHidden = frameRef.current?.checkVisibility?.() === false;

    if (isLeaving && (isHidden || readReducedMotion())) {
      showCurrent();
    }
  });

  /** 中身の要素（`PressRipple` など）の動きの終わりも枠へ伝わるので、枠そのものの消える動きの終わりだけで入れ替える。 */
  function finishLeaving(event: AnimationEvent<HTMLDivElement>): void {
    if (isLeaving && event.target === event.currentTarget) {
      showCurrent();
    }
  }

  if (shown.key === null) {
    return null;
  }

  const enterMotion = shown.hasFadeIn ? "animate-fade-in" : "";

  return (
    <div
      {...frame}
      key={shown.key}
      ref={frameRef}
      inert={isLeaving}
      onAnimationEnd={finishLeaving}
      className={`motion-reduce:animate-none ${isLeaving ? "animate-fade-out" : enterMotion} ${className}`}
    >
      {shown.children}
    </div>
  );
}
