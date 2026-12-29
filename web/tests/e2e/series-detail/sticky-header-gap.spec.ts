/**
 * スクロールの枠の上端に、留まった見出しの下を通る中身が見えないかを、画面の画素で見る。
 * 見出しと枠の隙間は、画素比が端数の端末（`e2e-android`）だけに空く。
 * iPhone の Safari の切れ端は `e2e-iphone` のブラウザの画素には出ないので、枠の中身が何であっても上端に見えないことを、すべての端末で確かめる。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForMotionEnd } from "@scripts/e2e";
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

/**
 * スクロールの枠（`frame`）の中を赤く塗る前後で、枠の上端をまたぐ画素が変わらないことを確かめる。
 * 留まる見出しも隠すので、枠の外の要素が上端を覆っていなければ失敗する。
 */
async function expectClipEdgeCovered(
  page: Page,
  frame: Locator,
): Promise<void> {
  // 上端が画素の境目に乗ると、覆いが無くても枠の中が見えず、検査が通ってしまうので、どの端末でも、上端を CSS の 1px の真ん中へずらす。
  await frame.evaluate((element) => {
    const { top } = element.getBoundingClientRect();
    const shiftPx = Math.floor(top) + 0.5 - top;

    (element.parentElement as HTMLElement).style.translate = `0 ${shiftPx}px`;
  });

  const box = await frame.boundingBox();

  if (box === null) {
    throw new Error("スクロールの枠が描かれていない");
  }

  const clip = {
    x: Math.ceil(box.x),
    y: Math.floor(box.y) - 1,
    width: Math.floor(box.width) - 1,
    height: 2,
  };

  await frame.evaluate((element) => {
    for (const child of element.children) {
      (child as HTMLElement).style.visibility = "hidden";
    }
  });

  const plain = await page.screenshot({ clip });

  await frame.evaluate((element) => {
    element.style.background = "red";
  });

  const painted = await page.screenshot({ clip });

  expect(painted.equals(plain), "枠の上端に、枠の中が見える").toBe(true);
}

test("詳細を開くと、どのスクロールの枠の上端も、枠の外の要素が覆う", async ({
  page,
}) => {
  const isDesktop = getViewport(page).width >= 768;
  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=america-kaitakushi",
  });

  try {
    const frames = isDesktop
      ? page.locator("[data-scroll-frame]")
      : page.getByTestId("detail-sheet").locator("[data-sheet-scroll]");

    // デスクトップの幅では、一覧パネルの年表と詳細カードの二つが並ぶ。
    await expect(frames).toHaveCount(isDesktop ? 2 : 1);
    // パネルとシートが出る動きが終わるまで、枠の位置は変わる。
    await waitForMotionEnd(page);

    for (const frame of await frames.all()) {
      await expectClipEdgeCovered(page, frame);
    }
  } finally {
    server.close();
  }
});
