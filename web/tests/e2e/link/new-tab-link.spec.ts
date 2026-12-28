/**
 * 別タブで開く文字のリンクと配信基盤のリンクを押すと地の色が付くことと、動きを減らす設定ではその色が薄れずに出ることを、スマホとデスクトップの幅で見る。
 *
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 配信の URL を持つ回があるシリーズの id。 */
const SERIES_ID = "wrightkyodai";

const TRANSPARENT = "rgba(0, 0, 0, 0)";

/** 文字のリンクと配信基盤のリンクを持つ画面を開き、`run` へ 2 つのリンクを順に渡して、終わったら `server` を閉じる。 */
async function withLinks(
  page: Page,
  run: (link: Locator) => Promise<void>,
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
    await run(page.locator("[data-site-header] a[target='_blank']"));

    const detail =
      getViewport(page).width < 768
        ? page.getByTestId("detail-sheet")
        : page.getByRole("complementary").filter({
            has: page.getByRole("button", { name: "詳細を閉じる" }),
          });

    await detail.locator("ol > li").first().getByRole("button").click();
    await run(
      detail.locator("[data-listen-popover]:popover-open a[href*='spotify']"),
    );
  } finally {
    server.close();
  }
}

/** `link` を押して動きを止め、始まりと半ばの地の色を返す。 */
async function pressAndSample(
  link: Locator,
): Promise<{ start: string; middle: string }> {
  await expect(link).toHaveCSS("background-color", TRANSPARENT);
  await link.click();

  return link.evaluate((element) => {
    const [animation] = element.getAnimations();

    animation.pause();

    const sample = (time: number) => {
      animation.currentTime = time;

      return getComputedStyle(element).backgroundColor;
    };

    return { start: sample(0), middle: sample(450) };
  });
}

test("外部リンクを押すと地に色が付き、薄れていく", async ({ page }) => {
  await withLinks(page, async (link) => {
    const { start, middle } = await pressAndSample(link);

    expect(start).not.toBe(TRANSPARENT);
    expect(middle).not.toBe(start);
  });
});

test("動きを減らす設定では、押すと付く地の色が薄れない", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  await withLinks(page, async (link) => {
    const { start, middle } = await pressAndSample(link);

    expect(start).not.toBe(TRANSPARENT);
    expect(middle).toBe(start);
  });
});

test("押した直後にリンクが画面から消えても、出し直したリンクに地の色は付かない", async ({
  page,
}) => {
  await withLinks(page, async (link) => {
    await link.click();
    // 閉じた `popover` と同じく、`display: none` にして動きを取り消す。
    await link.evaluate(async (element) => {
      element.style.display = "none";
      await new Promise((resolve) => setTimeout(resolve, 100));
      element.style.display = "";
    });

    await expect(link).not.toHaveAttribute("data-press-flash", /.*/, {
      timeout: 100,
    });
  });
});
