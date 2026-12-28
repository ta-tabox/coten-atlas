"use client";

/**
 * サイトの外のページを別タブで開き、押すと地の色で応えるリンクの部品を置く。
 * 文字やマークの並びと余白は持たず、使う側が `children` と `className` で渡す。
 */

import { type ComponentProps, useState } from "react";

type NewTabLinkProps = Pick<
  ComponentProps<"a">,
  "href" | "className" | "children"
>;

/**
 * `href` を別タブで開くリンクを描き、押すと `data-press-flash` を付けて、`NewTabLink.css` の動きが終わると外す。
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
      className={className}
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
