/**
 * 地図に重ねる要素の重なりの順位を見る。
 * 見るのは、選択の粒がシート・一覧パネル・era スライダーの枠・詳細カードの奥に描かれることである。
 *
 * 順位は `globals.css` の変数を Tailwind のクラスで参照して決まるので、`next build` が吐いた `out/` の実物で、ブラウザが計算した `z-index` を比べる。
 * 粒はポインタの対象でないので、`elementFromPoint` では手前と奥を判定できない。
 */

import { expect, type Locator, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/**
 * `locator` の要素が地図の上で重なる順位を返す。
 * 要素と祖先のうち、`z-index` を持つ一番外側のものの値で、どれも持たなければ throw する。
 */
function getStackingOrder(locator: Locator): Promise<number> {
  return locator.evaluate((element) => {
    let order: number | null = null;

    for (
      let current: Element | null = element;
      current !== null;
      current = current.parentElement
    ) {
      const { zIndex } = getComputedStyle(current);

      if (zIndex !== "auto") {
        order = Number(zIndex);
      }
    }

    if (order === null) {
      throw new Error("z-index を持つ要素が無い");
    }

    return order;
  });
}

test("一覧でシリーズを選ぶと、飛び散る粒はシート・一覧パネル・era スライダーの枠・詳細カードより奥の順位を持つ", async ({
  page,
}) => {
  const isMobile = getViewport(page).width < 768;
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    if (isMobile) {
      await page
        .getByTestId("bottom-sheet")
        .getByTestId("bottom-sheet-handle")
        .click();
    }

    await page
      .getByRole("region", { name: /地図に出ているシリーズ/ })
      .locator("li button")
      .first()
      .click();

    // 粒の要素は `LONGEST_DURATION_MS` が過ぎると消えるので、重ねる部品より先に順位を読む。
    const particleOrder = await getStackingOrder(
      page.locator("[data-selection-particles]"),
    );
    const overlays = isMobile
      ? [page.getByTestId("bottom-sheet"), page.getByTestId("detail-sheet")]
      : [
          page.locator("[data-series-panel]"),
          page.getByTestId("era-slider"),
          page.getByRole("button", { name: "詳細を閉じる" }),
        ];

    for (const overlay of overlays) {
      expect(particleOrder).toBeLessThan(await getStackingOrder(overlay));
    }
  } finally {
    server.close();
  }
});
