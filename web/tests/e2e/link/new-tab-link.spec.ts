/**
 * 別タブで開く文字のリンクと配信基盤のリンクを押すと波が出て矢印が右上へ進み、文字のリンクは下線が伸びることと、押し下げただけでは矢印が進まないことと、動きを減らす設定では波を出さず動かさずに応えることを、スマホとデスクトップの幅で見る。
 *
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForMotionEnd } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 配信の URL を持つ回があるシリーズの id。 */
const SERIES_ID = "wrightkyodai";

const TRANSPARENT = "rgba(0, 0, 0, 0)";

/** 押してから見た目が戻るまでの時間（ミリ秒）より長い時間。 */
const RELEASE_MS = 1000;

/** 押した矢印の位置。 */
const PRESSED_ARROW = "4px -4px";

/**
 * ページの時計を止めて `link` を押す。
 *
 * 押した見た目を外すタイマーは、Playwright の `click` が戻るより先に切れることがあるので、時計を止め、要素の `click` を直に呼ぶ。
 */
async function press(page: Page, link: Locator): Promise<void> {
  await expect(link).toBeVisible();

  // 差し替えた時計では `requestAnimationFrame` が描画を待たずに進み、配信基盤のリンクが、シートのスクロールのイベントより先に開いて閉じることがあるので、差し替えは押す直前にする。
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
  await link.evaluate((element: HTMLElement) => element.click());
}

type Links = { text: Locator; listen: Locator };

/** 文字のリンクと配信基盤のリンクを持つ画面を開き、`run` へ 2 つのリンクを渡して、終わったら `server` を閉じる。 */
async function withLinks(
  page: Page,
  run: (links: Links) => Promise<void>,
): Promise<void> {
  const server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${SERIES_ID}`,
  });

  // 別タブの行き先へは実際につながない。
  await page
    .context()
    .route(/^https:\/\/(coten\.co\.jp|open\.spotify\.com)\//, (route) =>
      route.fulfill({ status: 200, body: "" }),
    );

  try {
    const detail =
      getViewport(page).width < 768
        ? page.getByTestId("detail-sheet")
        : page.getByRole("complementary").filter({
            has: page.getByRole("button", { name: "詳細を閉じる" }),
          });

    await detail.locator("ol > li").first().getByRole("button").click();
    await run({
      text: page.locator("[data-site-header] a[target='_blank']"),
      listen: detail.locator(
        "[data-listen-popover]:popover-open a[href*='spotify']",
      ),
    });
  } finally {
    server.close();
  }
}

test("文字のリンクを押すと、矢印が進んで下線が伸び、時間が過ぎると矢印が戻る", async ({
  page,
}) => {
  await withLinks(page, async ({ text }) => {
    const arrow = text.locator("svg").last();
    const underline = text.locator(".muted-link");

    await press(page, text);

    await expect(arrow).toHaveCSS("translate", PRESSED_ARROW);
    await expect(underline).toHaveCSS("background-size", "100% 1px");

    await page.clock.runFor(RELEASE_MS);

    await expect(arrow).not.toHaveCSS("translate", PRESSED_ARROW);
  });
});

test("押し下げただけで離していない間は、矢印が進まない", async ({ page }) => {
  await withLinks(page, async ({ text }) => {
    const arrow = text.locator("svg").last();

    await text.hover();
    await page.mouse.down();

    await waitForMotionEnd(page);

    await expect(arrow).not.toHaveCSS("translate", PRESSED_ARROW);
  });
});

test("配信基盤のリンクを押すと、波が出て矢印が進む", async ({ page }) => {
  await withLinks(page, async ({ listen }) => {
    await press(page, listen);

    await expect(listen.locator("[data-press-ripple]")).toHaveCount(1);
    await expect(listen.locator("svg").last()).toHaveCSS(
      "translate",
      PRESSED_ARROW,
    );
  });
});

test("動きを減らす設定では、文字のリンクの矢印と下線は動かない", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  await withLinks(page, async ({ text }) => {
    await expect(text.locator("svg").last()).toHaveCSS(
      "transition-property",
      "none",
    );
    await expect(text.locator(".muted-link")).toHaveCSS(
      "transition-property",
      "none",
    );
  });
});

test("動きを減らす設定では、配信基盤のリンクを押すと地の色が出て、波は出ない", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  await withLinks(page, async ({ listen }) => {
    await expect(listen).toHaveCSS("background-color", TRANSPARENT);
    await press(page, listen);

    await expect(listen).not.toHaveCSS("background-color", TRANSPARENT);
    await expect(listen.locator("[data-press-ripple]")).toHaveCount(0);
  });
});
