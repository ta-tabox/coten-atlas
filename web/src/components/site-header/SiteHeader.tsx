/**
 * 画面上端のヘッダーを置く。
 * サイト名と非公式の副題の表題・番組公式と `/about` へのリンクを載せ、出典表記の全文は持たず `/about` が持つ。
 *
 * 副題 `AN UNOFFICIAL FAN ATLAS` を、どの幅でも名前と対で出す。
 * 番組名を含む名前は番組公式のサービスと取り違えられうるので、副題を省くと非公式であることが画面から消える。
 * 名前・副題・二つのリンクは、360px の幅でも省かず一行に収める。
 * リンクの文字は、副題の文字と下端（ベースライン）を揃える。
 */

import Link from "next/link";
import ExternalTextLink from "@/components/link/ExternalTextLink";
import { OFFICIAL_SITE_URL } from "@/lib/links/official-url";
import { SITE_TITLE } from "@/lib/site/title";

type SiteHeaderProps = {
  /**
   * ヘッダーを置くページ。
   * `about` は自分の見出しを `h1` に持つので、サイト名を見出しにしない。
   */
  currentPage: "map" | "about";
};

/** 高さをトークン `--spacing-header` に揃えたヘッダーを描く。 */
export default function SiteHeader({ currentPage }: SiteHeaderProps) {
  const SiteName = currentPage === "map" ? "h1" : "p";

  return (
    <header
      data-site-header
      className="grid h-header grid-cols-[auto_auto] content-center items-baseline-last justify-between gap-2 border-b border-rule bg-paper px-3 pt-2 font-body text-ink sm:px-5"
    >
      <div>
        <SiteName className="font-heading text-base leading-tight font-bold tracking-normal text-heading sm:text-lg sm:tracking-wide">
          <Link
            href="/"
            className="transition-opacity duration-300 hover:opacity-70"
          >
            {SITE_TITLE.name}
          </Link>
        </SiteName>
        <p className="text-[0.5625rem] leading-tight tracking-[0.12em] text-ink-muted">
          {SITE_TITLE.subtitle}
        </p>
      </div>

      <nav className="flex items-baseline gap-2 text-sm sm:gap-3">
        {/* 公式サイトと `/about` のリンクは、文字の大きさのままでは指で押しにくいので、押せる範囲を文字の外へ広げる。
            ヘッダーの中でリンクの上下に押せる要素は無いので、広げる量は `touch-area` の既定より大きくする。 */}
        <ExternalTextLink
          href={OFFICIAL_SITE_URL}
          note="新しいタブで開く"
          className="touch-area [--touch-area-y:0.75rem]"
        >
          Official
        </ExternalTextLink>
        <Link
          href="/about"
          aria-current={currentPage === "about" ? "page" : undefined}
          className="muted-link relative inline-flex items-center gap-1 whitespace-nowrap touch-area [--touch-area-y:0.75rem]"
        >
          About
        </Link>
      </nav>
    </header>
  );
}
