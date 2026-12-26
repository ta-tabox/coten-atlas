/**
 * デスクトップの幅で、一覧パネルを閉じたときに地図の上へ出る、タグの絞り込みを解除するボタンの e2e。
 * スマホの幅のボタンは `tests/e2e/bottom-sheet/mobile-sheet.spec.ts` が見る。
 */

import { expect, test } from "@playwright/test";
import { exportRoot, openExport } from "@scripts/smoke";

test("絞り込んだまま一覧パネルを閉じると、開くボタンの下に解除のボタンが出て、押すと絞り込みが外れて消える", async ({
  page,
}) => {
  const width = page.viewportSize()?.width ?? 0;

  test.skip(width < 768, "一覧パネルはデスクトップの幅だけに置く");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const clearButton = page.locator('[data-tag-filter-clear="backdrop"]');
    const openButton = page.getByRole("button", { name: "シリーズ一覧を開く" });
    const tags = page.getByRole("list", { name: "タグで絞り込む" });

    await expect(tags).toBeHidden();
    await page.locator("[data-tag-filter-toggle]").click();
    await tags.getByRole("button").first().click();
    await expect(tags.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(clearButton).toBeHidden();

    await page.getByRole("button", { name: "一覧を閉じる" }).click();
    await expect(clearButton).toBeVisible();

    const openBox = await openButton.boundingBox();
    const clearBox = await clearButton.boundingBox();

    expect(clearBox?.y).toBeGreaterThanOrEqual(
      (openBox?.y ?? Number.POSITIVE_INFINITY) + (openBox?.height ?? 0),
    );

    await clearButton.click();
    await expect(clearButton).toBeHidden();

    await openButton.click();
    await expect(tags.locator('[aria-pressed="true"]')).toHaveCount(0);
  } finally {
    server.close();
  }
});
