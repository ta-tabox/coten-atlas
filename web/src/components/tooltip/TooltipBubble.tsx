/**
 * ツールチップの見た目（地・角丸・余白・文字の色と大きさ）を描く部品を置く。
 * 出し入れと位置は持たず、`Tooltip` と `SeriesTooltipOverlay` が持つ。
 */

import type { ReactNode } from "react";

/** `children` を、下が少し透ける濃い地に、白い小さな文字で描く。 */
export default function TooltipBubble({ children }: { children: ReactNode }) {
  return (
    <span className="block rounded-md bg-ink/85 px-2.5 py-1 font-body text-[0.75rem] text-paper">
      {children}
    </span>
  );
}
