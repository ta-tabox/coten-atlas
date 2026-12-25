/**
 * シリーズのカード・era スライダーの見出しの題名・配信のリンクのツールチップを見る。
 * 見るのは、ホバーとキーボードのフォーカスで出ることと、カーソルが変わらないことと、スクロールする枠やポップアップに切り取られず画面に収まることである。
 *
 * 出すまでの時間と、押下・Esc・タッチの扱いは `Tooltip.test.tsx` が検証するので、ここには書かない。
 */

import type http from "node:http";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { exportRoot, openExport } from "@scripts/smoke";

let server: http.Server | undefined;

/** 選択が無い間の一覧パネルに並ぶ、地図に出ているシリーズのカードを返す。 */
function onMapCards(page: Page): Locator {
  return page
    .getByRole("region", { name: /^地図に出ているシリーズ/ })
    .locator("li button");
}

/**
 * 出ているツールチップがただ一つで、`text` を持ち、全体が画面の中で最前面に描かれていることを確かめる。
 * ツールチップはポインタを受けないので、隅が最前面かを調べる間だけ受けるようにする。
 */
async function expectTooltipOnTop(
  page: Page,
  text: string | null,
): Promise<void> {
  const tooltip = page.locator("[data-tooltip]");

  await expect(tooltip).toHaveText(text ?? "");
  await expect(tooltip).toBeInViewport({ ratio: 1 });

  const isOnTop = await tooltip.evaluate((element) => {
    element.style.pointerEvents = "auto";

    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const points = [
      [centerX, rect.top + 1],
      [centerX, rect.bottom - 1],
      [rect.left + 1, centerY],
      [rect.right - 1, centerY],
    ];
    const isHit = points.every(
      ([x, y]) => document.elementFromPoint(x, y) === element,
    );

    element.style.pointerEvents = "";

    return isHit;
  });

  expect(isOnTop).toBe(true);
}

/** `target` の中央の、最前面の要素のカーソルの形を返す。 */
function getCursorAt(target: Locator): Promise<string> {
  return target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );

    return hit === null ? "" : getComputedStyle(hit).cursor;
  });
}

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(
    testInfo.project.name !== "e2e-desktop",
    "タッチの端末にはホバーが無い",
  );

  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

test("一覧のカードにマウスを載せると、シリーズ名のツールチップが切り取られずに出て、カーソルはポインターのまま変わらず、離すと消える", async ({
  page,
}) => {
  const card = onMapCards(page).first();
  const title = await card.locator("[data-series-title]").textContent();

  await card.hover();
  await expectTooltipOnTop(page, title);
  expect(await getCursorAt(card)).toBe("pointer");

  await page.mouse.move(0, 0);
  await expect(page.locator("[data-tooltip]")).toHaveCount(0);
});

test("キーボードで一覧の画面の外のカードへフォーカスを移すと、スクロールした後のカードのすぐ上か下にツールチップが出る", async ({
  page,
}) => {
  const cards = onMapCards(page);
  const lastIndex = (await cards.count()) - 1;

  // `focus()` は、直前の操作がキーボードのときだけ `:focus-visible` になる。
  await cards.nth(lastIndex - 1).focus();
  await page.keyboard.press("Tab");

  const card = cards.nth(lastIndex);

  await expect(card).toBeFocused();
  await expectTooltipOnTop(
    page,
    await card.locator("[data-series-title]").textContent(),
  );

  await expect
    .poll(async () => {
      const cardBox = await card.boundingBox();
      const tooltipBox = await page.locator("[data-tooltip]").boundingBox();

      if (cardBox === null || tooltipBox === null) {
        return null;
      }

      return Math.round(
        Math.max(
          cardBox.y - (tooltipBox.y + tooltipBox.height),
          tooltipBox.y - (cardBox.y + cardBox.height),
        ),
      );
    })
    .toBe(6);
});

test("era スライダーの見出しの題名にマウスを載せると、題名のツールチップが出る", async ({
  page,
}) => {
  const card = onMapCards(page).first();
  const title = (await card.locator("[data-series-title]").textContent()) ?? "";

  await card.click();

  const heading = page.getByTestId("era-slider").getByText(title);

  await heading.hover();
  await expectTooltipOnTop(page, title);
});

test("配信のリンクにマウスを載せるかフォーカスを移すと、開いているポップアップを閉じずに、ポップアップの手前にツールチップが出る", async ({
  page,
}) => {
  await onMapCards(page).first().click();

  const popover = page.locator("[data-listen-popover]:popover-open");

  await page.locator("button[popovertarget]").first().click();
  await expect(popover).toBeVisible();

  const links = popover.getByRole("link");

  await links.first().hover();
  await expectTooltipOnTop(page, "Spotify で開く");
  await expect(popover).toBeVisible();

  await page.mouse.move(0, 0);
  await expect(page.locator("[data-tooltip]")).toHaveCount(0);

  await links.first().focus();
  await page.keyboard.press("Tab");
  await expect(links.nth(1)).toBeFocused();
  await expectTooltipOnTop(page, "Apple Podcasts で開く");
  await expect(popover).toBeVisible();
});
