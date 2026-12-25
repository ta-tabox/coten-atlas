/**
 * デスクトップの幅で、一覧パネルのモードのタブの文言とシリーズの名前が収まるかと、タブの名前が件数の桁数で動かないかと、カードの左右の端がタブと揃うかを見る。
 * パネルの位置と地図の視野の余白の一致は `panel-clearance.spec.ts` が見る。
 */

import { expect, test } from "@playwright/test";
import { loadCatalogSeries } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 省略せずに全文を出す名前の長さの上限（文字数）。 */
const FULL_TITLE_LENGTH = 13;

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

test("地図のシリーズの件数が 1 桁・2 桁・3 桁のどれでも、タブの名前の位置は変わらない", async ({
  page,
}) => {
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const tab = page.getByRole("button", { name: /^地図のシリーズ/ });

    // 件数はカタログの中身で変わるので、描いた数字を書き換えて桁数を揃える。
    const labelLefts = await tab.evaluate((button) => {
      const count = button.querySelector("span");
      const label = document.createRange();

      if (count === null || button.firstChild === null) {
        throw new Error("タブに名前か件数が無い");
      }

      label.selectNode(button.firstChild);

      return ["8", "88", "888"].map((text) => {
        count.textContent = text;

        return label.getBoundingClientRect().left;
      });
    });

    expect(labelLefts).toEqual([labelLefts[0], labelLefts[0], labelLefts[0]]);
  } finally {
    server.close();
  }
});

test(`${FULL_TITLE_LENGTH} 文字までのシリーズの名前は、選択中の行でも省略されない`, async ({
  page,
}) => {
  const titles = loadCatalogSeries(exportRoot())
    .map((row) => row.title)
    .filter((title) => [...title].length <= FULL_TITLE_LENGTH);
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    await page.getByRole("button", { name: /^横断テーマ/ }).click();

    // 選択中も一覧の行が残るのは、横断テーマのモードだけである。
    const row = page
      .locator('[data-section="cross-theme"]')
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

    expect(widthInEm).toBeGreaterThanOrEqual(FULL_TITLE_LENGTH);

    // 全シリーズは一度に一覧へ並ばないので、一つの行の名前を差し替えて測る。
    const truncated = await seriesTitle.evaluate(
      (element, titles) =>
        titles.filter((title) => {
          element.textContent = title;

          return element.scrollWidth > element.clientWidth;
        }),
      titles,
    );

    expect(titles.length).toBeGreaterThan(0);
    expect(truncated).toEqual([]);
  } finally {
    server.close();
  }
});

test("カードの幅を超えるシリーズの名前は、折り返さず末尾を省略する", async ({
  page,
}) => {
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const seriesTitle = page
      .locator('[data-section="on-map"] [data-series-title]')
      .first();

    await expect(seriesTitle).toHaveCSS("text-overflow", "ellipsis");

    // カードの幅を超える名前はカタログに無いので、長い名前へ差し替えて測る。
    const measured = await seriesTitle.evaluate((element) => {
      const height = element.getBoundingClientRect().height;
      element.textContent = "あ".repeat(40);

      return {
        addedHeight: element.getBoundingClientRect().height - height,
        isCut: element.scrollWidth > element.clientWidth,
      };
    });

    expect(measured).toEqual({ addedHeight: 0, isCut: true });
  } finally {
    server.close();
  }
});

test("一覧のカードと年表の選択中のカードの左右の端は、モードのタブの枠と揃う", async ({
  page,
}) => {
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const tabs = await page.locator("[data-mode-switch]").boundingBox();
    const row = page
      .locator('[data-section="on-map"]')
      .getByRole("button")
      .first();
    const selectedCard = page.locator("[data-selected-card]");

    const rowBox = await row.boundingBox();

    await row.click();
    await expect(selectedCard).toBeVisible();

    for (const box of [rowBox, await selectedCard.boundingBox()]) {
      expect(box?.x).toBeCloseTo(tabs?.x ?? Number.NaN, 0);
      expect(box?.width).toBeCloseTo(tabs?.width ?? Number.NaN, 0);
    }
  } finally {
    server.close();
  }
});
