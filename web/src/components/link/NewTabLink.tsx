"use client";

/**
 * サイトの外のページを別タブで開き、押すと地の色を付けるリンクの部品を置く。
 * 文字やマークの並びと余白は持たず、使う側が `children` と `className` で渡す。
 */

import { type ComponentProps, useEffect, useRef, useState } from "react";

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
  className = "",
  children,
}: NewTabLinkProps) {
  const [isFlashing, setIsFlashing] = useState(false);
  const linkRef = useRef<HTMLAnchorElement>(null);

  // 動きの途中でリンクが画面から消えると `animationend` が来ず、出し直したときに色が付くので、取り消しでも外す。
  // React は `animationcancel` の props を持たないので、要素に直に登録する。
  useEffect(() => {
    const link = linkRef.current;

    function stopFlash(event: Event): void {
      // 中身の要素の動きの終わりも伝わるので、リンク自身の動きだけを受ける。
      if (event.target === link) {
        setIsFlashing(false);
      }
    }

    link?.addEventListener("animationend", stopFlash);
    link?.addEventListener("animationcancel", stopFlash);

    return () => {
      link?.removeEventListener("animationend", stopFlash);
      link?.removeEventListener("animationcancel", stopFlash);
    };
  }, []);

  return (
    <a
      ref={linkRef}
      href={href}
      // 動きを減らす設定では薄れさせず、同じ時間だけ同じ色を出して、一度に消す。
      className={`data-press-flash:animate-press-flash data-press-flash:motion-reduce:[animation-timing-function:steps(1,end)] ${className}`}
      target="_blank"
      rel="noopener noreferrer"
      data-press-flash={isFlashing || undefined}
      onClick={() => setIsFlashing(true)}
    >
      {children}
    </a>
  );
}
