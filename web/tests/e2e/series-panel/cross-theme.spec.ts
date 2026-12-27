/**
 * 公開画面で、一覧の切り替え（デスクトップの幅ではタブ、スマホの幅ではトグル）から横断テーマのモードに入り、横断テーマのシリーズを選んで詳細を開き、同じ切り替えでモードから戻る流れを見る。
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

test("一覧の切り替えで横断テーマのモードに入り、シリーズを選んで詳細を開き、地図のシリーズへ切り替えてモードから出る", async ({
  page,
}) => {
  const veil = page.locator("[data-cross-theme-veil]");
  const modeSwitch = page.locator("[data-mode-switch]");
  const crossThemeSection = page.getByRole("region", { name: "横断テーマ" });

  await expect(veil).toHaveCount(0);

  await modeSwitch.getByRole("button", { name: /横断テーマ/ }).click();

  await expect(veil).toBeVisible();
  await expect(page.locator("[data-cross-theme-notice]")).toBeVisible();

  await crossThemeSection
    .getByRole("button", { name: CROSS_THEME_TITLE })
    .click();

  await expect(
    page.getByRole("heading", { level: 2, name: CROSS_THEME_TITLE }),
  ).toBeVisible();

  // スマホの幅のシートは、詳細を出している間はトグルを出さないので、詳細の見出しの × で一覧へ戻ってからトグルを押す。
  if (!isDesktopWidth(page)) {
    await page.getByRole("button", { name: "選択を解除" }).click();
  }

  await modeSwitch.getByRole("button", { name: /^地図/ }).click();

  await expect(veil).toHaveCount(0);
  await expect(crossThemeSection).toHaveCount(0);

  // スマホの幅のシートは、モードに入る前の peek の段へ戻り、peek の段は一覧の区画を描かない。
  if (!isDesktopWidth(page)) {
    await expect(page.getByTestId("bottom-sheet")).toHaveAttribute(
      "data-stage",
      "peek",
    );
    return;
  }

  await expect(
    page.getByRole("region", { name: /地図に出ているシリーズ/ }),
  ).toBeVisible();
});
