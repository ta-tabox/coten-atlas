/**
 * デスクトップの幅で、一覧パネルのモードのタブの文言とシリーズの名前が一行に収まるかを見る。
 * パネルの位置と地図の視野の余白の一致は `panel-clearance.spec.ts` が見る。
 */

import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

const CATALOG = path.join(exportRoot(), "../../catalog");

/** 一行に収める名前の長さの上限（文字数）で、これより長い名前は 2 行を許す。 */
const ONE_LINE_TITLE_LENGTH = 13;

test.beforeEach(({ page }) => {
  test.skip(getViewport(page).width < 768, "一覧パネルはデスクトップの幅だけ");
});

test("モードのタブの文言は、タブからはみ出さず一行に収まる", async ({
  page,
}) => {
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const tabs = page.locator("[data-mode-switch] button");

    await expect(tabs).toHaveCount(2);

    // タブの文言は折り返さない指定なので、収まらないときは横にはみ出す。
    const overflows = await tabs.evaluateAll((buttons) =>
      buttons.map((button) => button.scrollWidth - button.clientWidth),
    );

    expect(overflows).toEqual([0, 0]);
  } finally {
    server.close();
  }
});

test("13 文字までのシリーズの名前は、選択中の行でも一行に収まる", async ({
  page,
}) => {
  const series: { title: string }[] = JSON.parse(
    fs.readFileSync(path.join(CATALOG, "series.json"), "utf8"),
  );
  const titles = series
    .map((row) => row.title)
    .filter((title) => [...title].length <= ONE_LINE_TITLE_LENGTH);
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const row = page
      .locator('[data-section="on-map"]')
      .getByRole("button")
      .first();

    // 選択中の行は左の余白が広く太字なので、名前に使える幅が一番狭い。
    await row.click();
    await expect(row).toHaveAttribute("aria-current", "true");

    const seriesTitle = row.locator("[data-series-title]");

    // 全角 1 文字の描かれる幅はフォントで 1em より狭くなりうるので、名前の欄の幅は文字の大きさから確かめる。
    const widthInEm = await seriesTitle.evaluate(
      (element) =>
        element.getBoundingClientRect().width /
        Number.parseFloat(getComputedStyle(element).fontSize),
    );

    expect(widthInEm).toBeGreaterThanOrEqual(ONE_LINE_TITLE_LENGTH);

    // 全シリーズは一度に一覧へ並ばないので、一つの行の名前を差し替えて測る。
    const wrapped = await seriesTitle.evaluate((element, titles) => {
      element.textContent = "あ";
      const lineHeight = element.getBoundingClientRect().height;

      return titles.filter((title) => {
        element.textContent = title;

        return element.getBoundingClientRect().height > lineHeight;
      });
    }, titles);

    expect(titles.length).toBeGreaterThan(0);
    expect(wrapped).toEqual([]);
  } finally {
    server.close();
  }
});
