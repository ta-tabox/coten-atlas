"use client";

/**
 * 中身が渡されると角から広がって現れ、中身が無くなると、最後の中身を描き続けたまま縮んで消える枠の部品を置く。
 * 例: シリーズを選ぶと詳細カードが広がって現れ、選択が外れると、直前まで出していたカードを縮めてから取り除く。
 *
 * 閉じている間も中身を残して開閉するパネルは、この枠でなく `CollapsiblePanel` で囲む。
 */

import { type ReactNode, useLayoutEffect, useRef } from "react";
import { usePresenceMotion } from "@/components/motion/use-presence-motion";

type PresenceMotionBoxProps = {
  /**
   * 枠の見た目。
   * 広がる元の角も `origin-*` で決める。
   */
  className: string;
  /** 出す中身が無ければ null。 */
  children: ReactNode | null;
};

/** `children` を、出入りに動きの付く枠で囲んで描き、`children` が null で動きも終わっていれば何も描かない。 */
export default function PresenceMotionBox({
  className,
  children,
}: PresenceMotionBoxProps) {
  const { isPresent, motionClassName, motionProps } = usePresenceMotion(
    children !== null,
  );
  const lastChildren = useRef(children);

  useLayoutEffect(() => {
    if (children !== null) {
      lastChildren.current = children;
    }
  });

  if (!isPresent) {
    return null;
  }

  return (
    <div {...motionProps} className={`${className} ${motionClassName}`}>
      {children ?? lastChildren.current}
    </div>
  );
}
