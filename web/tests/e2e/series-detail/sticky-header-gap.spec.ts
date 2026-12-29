/**
 * 詳細のシートで、上端に留まるタブの行とスクロールの枠の間に、下を通る中身が見えないかを、画面の画素で見る。
 * 隙間は、画素比が端数の端末（`e2e-android`）だけに空く。
 */

import { expect, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** スクロールの位置（px）で、位置の端数によって隙間の空き方が変わるので、端数の違う値を並べる。 */
const SCROLL_OFFSETS = [142.4, 259.5, 270.8, 282.1, 293.4];

test("詳細のシートをスクロールしても、留まったタブの行の上に中身が見えない", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=america-kaitakushi",
  });

  try {
    const sheet = page.getByTestId("detail-sheet");
    const scroll = sheet.locator("[data-sheet-scroll]");

    for (const tab of ["エピソード", "同じ時代"]) {
      await sheet
        .locator("[data-detail-tabs] button", { hasText: tab })
        .click();
      await expect(sheet).toHaveAttribute("data-stage", "expanded");

      const rows = sheet.getByRole("listitem");

      await expect(rows.first()).toBeVisible();

      for (const offset of SCROLL_OFFSETS) {
        await scroll.evaluate((element, top) => {
          element.scrollTop = top;
        }, offset);
        // ラベルの途中で止まったと見なす動きとシートの高さの動きが終わるまで、枠の位置は変わる。
        await page.waitForTimeout(500);

        const box = await scroll.boundingBox();

        if (box === null) {
          throw new Error("スクロールの枠が描かれていない");
        }

        // タブの文字を含まない、枠の上端をまたぐ帯。
        const clip = {
          x: Math.ceil(box.x),
          y: Math.floor(box.y) - 2,
          width: 250,
          height: 6,
        };
        const shown = await page.screenshot({ clip });

        await scroll.evaluate((element) => {
          for (const item of element.querySelectorAll("li")) {
            item.style.visibility = "hidden";
          }
        });

        const hidden = await page.screenshot({ clip });

        await scroll.evaluate((element) => {
          for (const item of element.querySelectorAll("li")) {
            item.style.visibility = "";
          }
        });

        expect(
          shown.equals(hidden),
          `${tab} を ${offset}px スクロールすると、タブの行の上に中身が見える`,
        ).toBe(true);
      }
    }
  } finally {
    server.close();
  }
});
