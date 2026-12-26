"use client";

/**
 * スクロールしても上端に留まる区画の見出しと、中身が見出しの下へ隠れている間だけ見出しのすぐ下で中身をぼかす部品を置く。
 * 見出しの中身と余白は持たず、使う側が渡す。
 * ぼかしの見た目は `ScrollFrame.css` の `[data-scroll-edge]` が持つ。
 */

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

/** 見出しが区画の上端からこの距離（px）より離れたら、中身が隠れ始めたと見なす値で、区画の上の罫線と端数の揺れではぼかしを出さない大きさにする。 */
const HIDING_THRESHOLD_PX = 2;

type StickyHeaderProps = {
  /** 見出しの余白と、中身の並べ方を決める Tailwind のクラス。 */
  className?: string;
  /** 中身が隠れている間に、見出しのすぐ下で中身をぼかすか。 */
  hasEdge?: boolean;
  children: ReactNode;
};

/** `children` を、親の要素（区画）をスクロールしている間、枠の上端に留まる見出しとして描く。 */
export default function StickyHeader({
  className = "",
  hasEdge = true,
  children,
}: StickyHeaderProps) {
  const [isHiding, setIsHiding] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    function sync(): void {
      const header = headerRef.current;
      const section = header?.parentElement;

      if (header && section) {
        setIsHiding(
          header.getBoundingClientRect().top -
            section.getBoundingClientRect().top >
            HIDING_THRESHOLD_PX,
        );
      }
    }

    sync();

    // 見出しを入れた枠のスクロールは window まで泡立たないので、capture で受ける。
    window.addEventListener("scroll", sync, { capture: true, passive: true });

    return () => window.removeEventListener("scroll", sync, { capture: true });
  }, []);

  return (
    // 留まらない間は、区画の上の罫線を隠さないよう、地を上へ伸ばさない。
    <div
      ref={headerRef}
      className={`sticky top-0 z-10 bg-paper ${isHiding ? "sticky-gap-cover" : ""}`}
    >
      <div className={className}>{children}</div>
      {hasEdge && (
        <div
          aria-hidden="true"
          data-scroll-edge
          data-scrolled={isHiding}
          className="[--scroll-edge-top:100%]"
        />
      )}
    </div>
  );
}
