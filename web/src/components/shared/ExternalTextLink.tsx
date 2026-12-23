/**
 * サイトの外のページを別タブで開く文字のリンクを置く。
 * 文字の右肩に矢印を添え、下線はホバーとキーボードのフォーカスで伸びる。
 */

import type { ReactNode } from "react";
import ArrowUpRightIcon from "@/components/icons/ArrowUpRightIcon";

type ExternalTextLinkProps = {
  href: string;
  /** リンクの名前の後ろに、スクリーンリーダーにだけ読ませる行き先の説明。 */
  note: string;
  /** リンクの要素の余白と文字の大きさ。 */
  className?: string;
  children: ReactNode;
};

/**
 * `children` と矢印を並べ、`href` を別タブで開くリンクを描く。
 *
 * noopener は開いたページに window.opener を渡さず、noreferrer は開いた先へ Referer ヘッダを送らない。
 */
export default function ExternalTextLink({
  href,
  note,
  className = "",
  children,
}: ExternalTextLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point ${className}`}
    >
      {/* 角丸が下線の両端を切るので、下線はリンクの要素でなく内側の要素に当てる。 */}
      <span className="muted-link flex items-center gap-1 whitespace-nowrap">
        {children}
        <ArrowUpRightIcon className="-ml-1 size-2.5 flex-none self-start" />
      </span>
      <span className="sr-only">（{note}）</span>
    </a>
  );
}
