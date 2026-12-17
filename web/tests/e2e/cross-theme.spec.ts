/**
 * 公開画面で、横断テーマのモードに入り、横断テーマのシリーズを選んで詳細を開き、モードから戻る流れを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 *
 * 選ぶシリーズは `catalog/series.json` の位置なしのシリーズのうち「お金の歴史」で、題を変えたらこのファイルも直す。
 */

import type http from "node:http";
import { expect, type Page, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 横断テーマの一覧で選ぶシリーズの題。 */
const CROSS_THEME_TITLE = "お金の歴史";

/** `md` の幅（px）で、これ以上がデスクトップの幅の配置になる。 */
const DESKTOP_MIN_WIDTH_PX = 768;

let server: http.Server | undefined;

test.beforeEach(async ({ page }) => {
  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** 画面がデスクトップの幅かを返す。 */
function isDesktopWidth(page: Page): boolean {
  return getViewport(page).width >= DESKTOP_MIN_WIDTH_PX;
}

test("ボタンで横断テーマのモードに入り、シリーズを選んで詳細を開き、「地図に戻る」でモードから出る", async ({
  page,
}) => {
  const backdrop = page.locator("[data-cross-theme-backdrop]");
  const crossThemeList = page.locator("[data-cross-theme-list]");

  await expect(backdrop).toHaveCount(0);

  await page.locator("[data-cross-theme-open]").click();

  await expect(backdrop).toBeVisible();
  await expect(
    crossThemeList.getByRole("heading", { name: /横断テーマ/ }),
  ).toBeVisible();

  await crossThemeList.getByRole("button", { name: CROSS_THEME_TITLE }).click();

  await expect(
    page.getByRole("heading", { level: 2, name: CROSS_THEME_TITLE }),
  ).toBeVisible();

  // スマホの幅のシートは、詳細を出している間は横断テーマの一覧を出さないので、詳細の「一覧へ」で一覧へ戻ってから地図へ戻る。
  if (!isDesktopWidth(page)) {
    await page.getByRole("button", { name: "一覧へ" }).click();
  }

  await crossThemeList.getByRole("button", { name: "地図に戻る" }).click();

  await expect(backdrop).toHaveCount(0);
  await expect(crossThemeList).toHaveCount(0);
  await expect(page.locator("[data-cross-theme-open]")).toBeVisible();
});
