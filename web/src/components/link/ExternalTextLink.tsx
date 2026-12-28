/**
 * サイトの外のページを別タブで開く文字のリンクを置く。
 * 文字の右肩に矢印を添え、下線はホバーとキーボードのフォーカスと押下で伸びる。
 * 別タブで開くことと押した反応は持たず、`NewTabLink` が持つ。
 */

import type { ReactNode } from "react";
import ArrowUpRightIcon from "@/components/icons/ArrowUpRightIcon";
import NewTabLink from "@/components/link/NewTabLink";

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
 */
export default function ExternalTextLink({
  href,
  note,
  className = "",
  children,
}: ExternalTextLinkProps) {
  return (
    // 押したときの波が文字の端に詰まらないよう左右に余白を取り、同じ幅の負の余白で周りの配置を保つ。
    <NewTabLink
      href={href}
      className={`group -mx-1 flex rounded-control px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${className}`}
    >
      {/* 角丸が下線の両端を切るので、下線はリンクの要素でなく内側の要素に当てる。 */}
      <span className="muted-link flex items-center gap-1 whitespace-nowrap">
        {children}
        <ArrowUpRightIcon className="-ml-1 size-2.5 flex-none self-start" />
      </span>
      <span className="sr-only">（{note}）</span>
    </NewTabLink>
  );
}
