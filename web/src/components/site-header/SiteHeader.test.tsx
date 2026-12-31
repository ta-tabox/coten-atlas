/**
 * ヘッダーに載る文言とリンクの先を固定する。
 * 幅ごとの収まりは CSS の担当なので、見るのは Playwright の E2E（`tests/e2e/site-header.spec.ts`）である。
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SiteHeader from "@/components/site-header/SiteHeader";

describe("SiteHeader", () => {
  it("/about へのリンクを持つ", () => {
    render(<SiteHeader currentPage="map" />);

    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/about",
    );
  });

  it("番組公式へのリンクを持つ", () => {
    render(<SiteHeader currentPage="map" />);

    expect(
      screen.getByRole("link", { name: "Official（新しいタブで開く）" }),
    ).toHaveAttribute("href", "https://coten.co.jp/services/cotenradio/");
  });

  it("サイト名は、このサイトのトップへのリンクになる", () => {
    render(<SiteHeader currentPage="map" />);

    expect(
      screen.getByRole("link", { name: "COTEN RADIO MAP" }),
    ).toHaveAttribute("href", "/");
  });

  it("サイト名を見出しに、非公式の副題をそのすぐ下に出す", () => {
    render(<SiteHeader currentPage="map" />);

    const heading = screen.getByRole("heading", { name: "COTEN RADIO MAP" });

    expect(heading.nextElementSibling).toHaveTextContent(
      "AN UNOFFICIAL FAN ATLAS",
    );
  });

  it("/about では、サイト名を見出しにせず、/about へのリンクが現在のページだと伝える", () => {
    render(<SiteHeader currentPage="about" />);

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});
