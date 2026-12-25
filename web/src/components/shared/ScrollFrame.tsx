"use client";

/**
 * 縦にスクロールする枠と、スクロールしている間だけ枠の上端に出す境界の線と影を描く部品を置く。
 * 枠の余白と、中身の並べ方は持たず、使う側が `className` で渡す。
 * 線と影の見た目は `globals.css` の `[data-scroll-edge]` が持つ。
 */

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/** 上端の境界を出し始めるスクロールの量（px）で、端末の端数の揺れで境界がちらつかない大きさにする。 */
const SCROLLED_THRESHOLD_PX = 2;

type ScrollFrameProps = {
  /** スクロールする枠の余白と、中身の並べ方を決める Tailwind のクラス。 */
  className: string;
  /** 変わると先頭へ戻す値で、中身が替わっても読んでいる位置を保つなら null。 */
  resetKey?: string | null;
  /**
   * 上端に境界を出すか。
   * 中身が上端に `StickyHeader` を留めるなら、境界は見出しの下端に出るので false にする。
   */
  hasEdge?: boolean;
  children: ReactNode;
};

/** `children` を縦にスクロールする枠へ入れ、先頭から離れている間だけ枠の上端に境界を出す。 */
export default function ScrollFrame({
  className,
  resetKey = null,
  hasEdge = true,
  children,
}: ScrollFrameProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 親が中身の位置を測って動かす前に先頭へ戻すので、`useEffect` でなく `useLayoutEffect` で走らせる。
  // biome-ignore lint/correctness/useExhaustiveDependencies: `resetKey` は読まず、変わったことだけを合図にする。
  useLayoutEffect(() => {
    if (scrollRef.current !== null) {
      scrollRef.current.scrollTop = 0;
    }
  }, [resetKey]);

  // overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
  return (
    <div className="relative flex min-h-0 flex-col">
      {hasEdge && (
        <div aria-hidden="true" data-scroll-edge data-scrolled={isScrolled} />
      )}
      <div
        ref={scrollRef}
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
