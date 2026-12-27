/**
 * エピソードの行の題の左端が「近い主題」のカードと揃うか・行の色がマウスを載せる前後でどう変わるか・スクロールで行が見出しの下へ隠れる間にぼかしが出るか・配信の URL を持たない回を押すと何が出るかを、スマホとデスクトップの幅で見る。
 * 配信基盤のリンクの開閉は持たず、`tests/e2e/bottom-sheet/mobile-sheet.spec.ts` が持つ。
 *
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** エピソードと近い主題のどちらも持つシリーズの id。 */
const SERIES_ID = "wrightkyodai";

/** エピソードが、詳細の高さに収まらずスクロールするほど多いシリーズの id。 */
const LONG_SERIES_ID = "marx-engels";

/** シリーズ `seriesId` を選んだ画面を開き、`run` へ詳細の要素と、スマホの幅かを渡して、終わったら配信を止める。 */
async function withDetail(
  page: Page,
  run: (detail: Locator, isMobile: boolean) => Promise<void>,
  seriesId: string = SERIES_ID,
): Promise<void> {
  const isMobile = getViewport(page).width < 768;
  const server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${seriesId}`,
  });

  try {
    const detail = isMobile
      ? page.getByTestId("detail-sheet")
      : page.getByRole("complementary").filter({
          has: page.getByRole("button", { name: "詳細を閉じる" }),
        });

    await expect(detail.locator("[data-episode-title]").first()).toBeVisible();
    await run(detail, isMobile);
  } finally {
    server.close();
  }
}

/** `locator` の最初の要素が見えるまで待ち、`locator` のすべての要素の文字の左端の位置（px）を、重複を除いて返す。 */
async function getTextLefts(locator: Locator): Promise<number[]> {
  await expect(locator.first()).toBeVisible();

  const lefts = await locator.evaluateAll((elements) =>
    elements.map((element) => {
      const range = document.createRange();

      range.selectNodeContents(element);

      return range.getBoundingClientRect().left;
    }),
  );

  return [...new Set(lefts)];
}

test("エピソードの題の左端は「近い主題」のカードの文字の左端と同じ位置にあり、タブを切り替えて戻しても動かない", async ({
  page,
}) => {
  await withDetail(page, async (detail, isMobile) => {
    const episodeTitles = detail.locator("[data-episode-title]");
    const relatedTitles = detail.locator("[data-series-title]");
    // デスクトップの詳細カードはタブを持たず、二つの一覧を縦に並べる。
    const showTab = async (name: string) => {
      if (isMobile) {
        await detail
          .locator("[data-detail-tabs] button", { hasText: name })
          .click();
      }
    };

    const episodeLefts = await getTextLefts(episodeTitles);

    expect(episodeLefts).toHaveLength(1);

    await showTab("近い主題");
    expect(await getTextLefts(relatedTitles)).toEqual(episodeLefts);

    await showTab("エピソード");
    expect(await getTextLefts(episodeTitles)).toEqual(episodeLefts);
  });
});

test("行の枠は普段は透明で、マウスを載せている間だけ枠・番号・ヘッドホンのアイコンが青くなる", async ({
  page,
}) => {
  test.skip(
    getViewport(page).width < 768,
    "ホバーはマウスを持つデスクトップだけで出る",
  );

  await withDetail(page, async (detail) => {
    const row = detail.locator("[data-episode-row]").first();
    const number = row.locator("[data-episode-number]");
    const icon = row.locator("svg");
    const point = await row.evaluate((element) => {
      const probe = document.createElement("span");

      probe.className = "text-action";
      element.append(probe);

      const { color } = getComputedStyle(probe);

      probe.remove();

      return color;
    });

    await expect(row).toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(number).not.toHaveCSS("color", point);
    await expect(icon).not.toHaveCSS("color", point);

    await row.hover();
    await expect(row).not.toHaveCSS("border-top-color", "rgba(0, 0, 0, 0)");
    await expect(number).toHaveCSS("color", point);
    await expect(icon).toHaveCSS("color", point);
  });
});

test("スクロールで行が見出しの下へ隠れている間だけ、見出しの下にぼかしが出る", async ({
  page,
}) => {
  await withDetail(
    page,
    async (detail, isMobile) => {
      if (isMobile) {
        await detail
          .locator("[data-detail-tabs] button", { hasText: "エピソード" })
          .click();
        await expect(detail).toHaveAttribute("data-stage", "expanded");
      }

      const edge = detail.locator("[data-scroll-edge]").first();
      const lastRow = detail.locator("[data-episode-row]").last();

      await expect(edge).toHaveCSS("opacity", "0");

      await lastRow.scrollIntoViewIfNeeded();
      await expect(edge).toHaveCSS("opacity", "1");

      await detail
        .locator("[data-episode-row]")
        .first()
        .evaluate((row) => row.scrollIntoView({ block: "end" }));
      await expect(edge).toHaveCSS("opacity", "0");
    },
    LONG_SERIES_ID,
  );
});

test("配信の URL を持たない回を押すと、聴けるリンクが無いことを伝える文が画面の中に出る", async ({
  page,
}) => {
  await page.route("**/catalog/episodes.json", async (route) => {
    const response = await route.fetch();
    const body = await response.text();

    await route.fulfill({
      response,
      body: body.replace(/"links":\s*\{[^}]*\}/g, '"links": {}'),
    });
  });

  await withDetail(page, async (detail) => {
    const row = detail.locator("ol > li").first().getByRole("button");

    await expect(row.locator("svg")).toHaveCount(0);
    await row.click();

    const popover = detail.locator("[data-listen-popover]:popover-open");

    await expect(popover).toHaveText("この回を聴けるリンクはありません。");
    await expect(popover).toBeInViewport({ ratio: 1 });
  });
});
