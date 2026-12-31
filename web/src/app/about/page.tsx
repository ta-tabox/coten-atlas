/**
 * 出典表記とライセンスの全文を置くページ。
 * 番組の権利がどこにあり、このリポジトリのライセンスがどこまで及ぶかを、公開と同時に読める場所へ集める。
 *
 * 同じことを言う文書が README の「出典と引用の範囲」「ライセンス」にある。
 * 読み手が違う（あちらはリポジトリを開いた人、ここはサイトを見た人）ので二つ在る。
 * 変えるときは両方を変える。
 * 片方だけ直すと `web/tests/about-readme.test.tsx` が失敗する。
 *
 * 画面の側で全文を持つのはこの 1 枚だけにする。
 * 画面上端のヘッダーが担うのは公式への導線とこのページへの到達で、表記の全文は持たない。
 *
 * 背景の地図は飾りで、`catalog/` の代表点をビルド時に読んで描く。
 */

import type { Metadata } from "next";
import Link from "next/link";
import AboutLink from "@/components/about/AboutLink";
import AboutMap from "@/components/about/AboutMap";
import AboutSection from "@/components/about/AboutSection";
import ExternalLinkIcon from "@/components/icons/ExternalLinkIcon";
import GitHubIcon from "@/components/icons/GitHubIcon";
import ScrollFrame from "@/components/scroll/ScrollFrame";
import SiteHeader from "@/components/site-header/SiteHeader";
import { loadLoci } from "@/lib/catalog-dir";
import { OFFICIAL_SITE_URL } from "@/lib/links/official-url";
import { SITE_TITLE } from "@/lib/site/title";

export const metadata: Metadata = {
  title: `このサイトについて | ${SITE_TITLE.name}`,
};

/** 出典と引用の範囲・ライセンスの全文を載せた、このサイトについてのページを描く。 */
export default function AboutPage() {
  return (
    <div className="flex h-dvh flex-col font-body text-ink">
      <div className="fixed inset-0">
        <AboutMap loci={loadLoci()} />
      </div>

      <div className="relative">
        <SiteHeader currentPage="about" />
      </div>

      {/* カードの上下に背景の地図を残すため、ページでなくカードの中身をスクロールさせる。 */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-10 sm:py-12">
        <main className="flex max-h-full w-full max-w-176 flex-col overflow-hidden rounded-box border border-frame bg-paper text-base leading-[1.9] shadow-panel">
          <ScrollFrame className="px-5 pt-6 pb-10 sm:px-14 sm:pt-10 sm:pb-14">
            <nav className="text-sm">
              <Link href="/" className="muted-link">
                ← 地図へ戻る
              </Link>
            </nav>

            <h1 className="mt-5 font-heading text-[1.75rem] leading-tight font-bold text-heading">
              このサイトについて
            </h1>

            <p className="mt-4">
              コテンラジオ（COTEN
              RADIO）の各シリーズが「いつ・どこの話か」を、世界地図と時系列の上へ置いて一望するサイトです。
            </p>

            <AboutSection title="出典と引用の範囲">
              <p>番組公式とは関係のない、非公式のファンサイトです。</p>

              <p>番組そのものの権利は制作元の COTEN に帰属します。</p>

              <p>
                地図と時代区分の上への整理はこのプロジェクトが独自に行ったもので、番組の見解ではありません。
              </p>

              <p>
                載せるのはシリーズ名とエピソードタイトルだけで、番組の説明文・ロゴ・カバーアート・出演者画像は使いません。
              </p>

              <AboutLink
                label="番組公式"
                href={OFFICIAL_SITE_URL}
                icon={ExternalLinkIcon}
              >
                COTEN RADIO（制作元 COTEN）
              </AboutLink>
            </AboutSection>

            <AboutSection title="ライセンス">
              <p>コードは MIT ライセンスです。</p>

              <p>
                <code>catalog/</code> のキュレーション層（
                <code>series.json</code>・<code>loci.geojson</code>・
                <code>eras.json</code>）は CC BY 4.0
                で、再利用には帰属表示が必要です。
              </p>

              <p>
                同じ <code>catalog/</code> でも <code>episodes.json</code>{" "}
                は番組の RSS
                由来なので、このリポジトリのライセンスは及びません。
              </p>

              <p>
                シリーズ名・エピソードタイトル・配信リンクも同じく範囲外で、権利は上の「出典と引用の範囲」のとおり制作元に帰属します。
              </p>

              <AboutLink
                label="リポジトリ"
                href="https://github.com/ta-tabox/coten-atlas"
                icon={GitHubIcon}
              >
                ta-tabox/coten-atlas
              </AboutLink>
            </AboutSection>
          </ScrollFrame>
        </main>
      </div>
    </div>
  );
}
