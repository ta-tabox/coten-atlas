"use client";

/**
 * 縦にスクロールする枠と、スクロールしている間だけ枠の上端に出す境界の線と影を描く部品を置く。
 * 枠の余白と、中身の並べ方は持たず、使う側が `className` で渡す。
 * 線と影の見た目は `globals.css` の `[data-scroll-edge]` が持つ。
 */

import { type ReactNode, useState } from "react";

/** 上端の境界を出し始めるスクロールの量（px）で、端末の端数の揺れで境界がちらつかない大きさにする。 */
const SCROLLED_THRESHOLD_PX = 2;

type ScrollFrameProps = {
  /** スクロールする枠の余白と、中身の並べ方を決める Tailwind のクラス。 */
  className: string;
  children: ReactNode;
};

/** `children` を縦にスクロールする枠へ入れ、先頭から離れている間だけ枠の上端に境界を出す。 */
export default function ScrollFrame({ className, children }: ScrollFrameProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  // overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
  return (
    <div className="relative flex min-h-0 flex-col">
      <div aria-hidden="true" data-scroll-edge data-scrolled={isScrolled} />
      <div
        onScroll={(event) =>
          setIsScrolled(event.currentTarget.scrollTop > SCROLLED_THRESHOLD_PX)
        }
        className={`min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
