/**
 * シリーズの行の山形が、押し下げただけでは進まないことと、波の出ない、動きを減らす設定では押し下げている間に進むことを、スマホとデスクトップの幅で見る。
 *
 * テストの対象は `next build` が出力した `out/` の実物なので、`pnpm build` の後でしか実行できない。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForMotionEnd } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 同じ時代のシリーズがあるシリーズの id。 */
const SERIES_ID = "wrightkyodai";

/** 押した山形が右へずれる距離。 */
const PRESSED_OFFSET = "4px";

/**
 * シリーズを選んだ画面を開き、`run` へ見えている先頭の行を渡して、終わったら `server` を閉じる。
 * スマホの幅では、行が出る「同じ時代」のタブを開いてから渡す。
 */
async function withRow(
  page: Page,
  run: (row: Locator) => Promise<void>,
): Promise<void> {
  const server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${SERIES_ID}`,
  });

  try {
    if (getViewport(page).width < 768) {
      await page
        .getByTestId("detail-sheet")
        .getByRole("button", { name: /^同じ時代/ })
        .click();
    }

    await waitForMotionEnd(page);
    await run(
      page
        .getByRole("button")
        .filter({ has: page.locator("[data-series-chevron]"), visible: true })
        .first(),
    );
  } finally {
    server.close();
  }
}

/** `row` を押し下げたまま離さず、動きが終わるまで待つ。 */
async function holdDown(page: Page, row: Locator): Promise<void> {
  await row.hover();
  await page.mouse.down();
  await waitForMotionEnd(page);
}

test("押し下げただけで離していない間は、山形が進まない", async ({ page }) => {
  await withRow(page, async (row) => {
    await holdDown(page, row);

    await expect(row.locator("[data-series-chevron]")).not.toHaveCSS(
      "translate",
      new RegExp(`^${PRESSED_OFFSET}`),
    );
  });
});

test("動きを減らす設定では、押し下げている間に山形が進む", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  await withRow(page, async (row) => {
    await holdDown(page, row);

    await expect(row.locator("[data-series-chevron]")).toHaveCSS(
      "translate",
      new RegExp(`^${PRESSED_OFFSET}`),
    );
  });
});
