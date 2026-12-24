"use client";

/**
 * 中身が替わって高さが変わると、前の高さから今の高さへ伸び縮みする枠の部品を置く。
 * 枠の見た目と中身は持たず、置く側が渡す。
 *
 * `DesktopMapOverlays` のように、フックを持たず部品を並べるだけの部品が使い、フックを持つ部品は `useHeightMotion` を直に使う。
 */

import type { ReactNode } from "react";
import { useHeightMotion } from "@/components/motion/use-height-motion";

type HeightMotionBoxProps = {
  className: string;
  children: ReactNode;
};

/** `children` を、高さの変化を動きにする枠で囲む。 */
export default function HeightMotionBox({
  className,
  children,
}: HeightMotionBoxProps) {
  const boxRef = useHeightMotion<HTMLDivElement>();

  return (
    <div ref={boxRef} className={className}>
      {children}
    </div>
  );
}
