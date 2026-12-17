"use client";

/**
 * デスクトップの幅の横断テーマのモードで、横断テーマの一覧を一覧パネルと同じ枠に入れて描く部品を置く。
 * 枠の中身は `CrossThemeList` が持つ。
 */

import type { ComponentProps } from "react";
import CrossThemeList from "@/components/cross-theme/CrossThemeList";

type CrossThemePanelProps = ComponentProps<typeof CrossThemeList>;

/** `CrossThemeList` を、角丸と罫線の枠に入れて描く。 */
export default function CrossThemePanel(props: CrossThemePanelProps) {
  return (
    <aside
      aria-label="横断テーマ"
      className="flex min-h-0 w-[18rem] max-w-full flex-col overflow-hidden rounded-box border border-rule bg-paper py-3 font-body leading-[1.6] text-ink shadow-sm"
    >
      <CrossThemeList {...props} />
    </aside>
  );
}
