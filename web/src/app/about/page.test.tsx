/**
 * 出典と引用の範囲の 4 点（非公式のファンサイトである旨・番組の権利の帰属・地図と時代区分への整理が独自である旨・番組公式への導線）と、ライセンスの範囲が、文言としてページに載っているかを固定する。
 * 載せる点とライセンスの範囲を決めた理由は docs/adr/20261226-quote-titles-only-from-show.md と docs/adr/20260827-license.md が持つ。
 * どの語を削除すると表記が成り立たなくなるかを、観点ごとに 1 本ずつ置く。
 *
 * 見るのは文言だけで、`out/about/index.html` として書き出され、開けるかどうかは Playwright のスモーク（`tests/smoke/about.spec.ts`）が見る。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage from "@/app/about/page";

/**
 * 描画した /about の全文。
 * 一つの文が複数の要素へ分かれても検出できるように textContent を見る。
 */
function renderedText(): string {
  const { container } = render(<AboutPage />);

  return container.textContent ?? "";
}

describe("出典と引用の範囲", () => {
  it("非公式のファンサイトである旨を書く", () => {
    expect(renderedText()).toContain("非公式のファンサイト");
  });

  it("番組の権利が制作元へ帰属する旨を書く", () => {
    expect(renderedText()).toContain("権利は制作元の COTEN に帰属します");
  });

  it("地図と時代区分への整理が独自である旨を書く", () => {
    expect(renderedText()).toContain(
      "独自に行ったもので、番組の見解ではありません",
    );
  });

  it("番組公式へ導線を持つ", () => {
    render(<AboutPage />);

    expect(screen.getByRole("link", { name: /制作元 COTEN/ })).toHaveAttribute(
      "href",
      "https://coten.co.jp/services/cotenradio/",
    );
  });
});

describe("ライセンス", () => {
  it("コードは MIT と書く", () => {
    expect(renderedText()).toContain("コードは MIT");
  });

  it("キュレーション層は CC BY 4.0 と書く", () => {
    expect(renderedText()).toContain(
      "キュレーション層（series.json・loci.geojson・eras.json）は CC BY 4.0",
    );
  });

  it("episodes.json はライセンスが及ばないと書く", () => {
    expect(renderedText()).toContain(
      "episodes.json は番組の RSS 由来なので、このリポジトリのライセンスは及びません",
    );
  });

  it("番組由来の要素は範囲外だと書く", () => {
    expect(renderedText()).toContain(
      "シリーズ名・エピソードタイトル・配信リンクも同じく範囲外",
    );
  });
});

describe("見出し", () => {
  it("ページの題だけを h1 にする", () => {
    render(<AboutPage />);

    const headings = screen.getAllByRole("heading", { level: 1 });

    expect(headings.map((heading) => heading.textContent)).toEqual([
      "このサイトについて",
    ]);
  });
});
