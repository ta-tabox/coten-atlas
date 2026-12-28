"use client";

/**
 * サイトの外のページを別タブで開き、押すと地の色を付けるリンクの部品を置く。
 * 文字やマークの並びと余白は持たず、使う側が `children` と `className` で渡す。
 */

import { type ComponentProps, useState } from "react";

type NewTabLinkProps = Pick<
  ComponentProps<"a">,
  "href" | "className" | "children"
>;

/**
 * `href` を別タブで開くリンクを描き、押すと地の色を一時的に付ける。
 *
 * noopener は開いたページに window.opener を渡さず、noreferrer は開いた先へ Referer ヘッダを送らない。
 */
export default function NewTabLink({
  href,
  className,
  children,
}: NewTabLinkProps) {
  const [isFlashing, setIsFlashing] = useState(false);

  return (
    <a
      href={href}
      // 動きを減らす設定では薄れさせず、同じ時間だけ同じ色を出して、一度に消す。
      className={`data-press-flash:animate-press-flash data-press-flash:motion-reduce:[animation-timing-function:steps(1,end)] ${className ?? ""}`}
      target="_blank"
      rel="noopener noreferrer"
      data-press-flash={isFlashing || undefined}
      onClick={() => setIsFlashing(true)}
      onAnimationEnd={() => setIsFlashing(false)}
    >
      {children}
    </a>
  );
}
