/**
 * 一覧パネルと一覧のシートと、詳細のシートの「同じ時代」で、縦に並ぶ操作と一覧の間隔が揃うかを見る。
 * 左右の端の位置は `panel-edges.spec.ts` が見る。
 */

import { expect, type Locator, test } from "@playwright/test";
import { getOnMapSeriesCards } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/**
 * 揃っていると見なす、間隔の差の上限（px）。
 * スマホのモードのタブは、同じ行の時代を変えるボタンより低く、行の中央に置くので、下が 1px 広い。
 */
const GAP_TOLERANCE_PX = 1;

/** `upper` の下端から `lower` の上端までの距離（px）を返し、画面に無い要素があれば throw する。 */
async function getGap(upper: Locator, lower: Locator): Promise<number> {
  const [upperBox, lowerBox] = await Promise.all([
    upper.boundingBox(),
    lower.boundingBox(),
  ]);

  if (upperBox === null || lowerBox === null) {
    throw new Error(`矩形を取れない: ${upper} / ${lower}`);
  }

  return lowerBox.y - (upperBox.y + upperBox.height);
}

/** `middle` の上と下の間隔が揃うことを確かめ、開閉や現れる動きが終わって揃うまで 5 秒待つ。 */
async function expectEvenGaps(
  upper: Locator,
  middle: Locator,
  lower: Locator,
): Promise<void> {
  await expect(async () => {
    const above = await getGap(upper, middle);
    const below = await getGap(middle, lower);

    expect(above).toBeGreaterThan(0);
    expect(Math.abs(above - below)).toBeLessThanOrEqual(GAP_TOLERANCE_PX);
  }).toPass({ timeout: 5_000 });
}

test("タグの行の上下の間隔が揃い、タグを開くと、タグの列は一覧より開閉するボタンに近い", async ({
  page,
}) => {
  const isMobile = getViewport(page).width < 768;
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const panel = isMobile
      ? page.getByTestId("bottom-sheet")
      : page.locator("[data-series-panel]");

    if (isMobile) {
      await panel.getByTestId("bottom-sheet-handle").click();
    }

    const filterToggle = panel.locator('[data-tag-filter-toggle="text"]');
    const card = getOnMapSeriesCards(panel).first();

    await expectEvenGaps(
      panel.locator("[data-mode-switch]"),
      filterToggle,
      card,
    );

    await filterToggle.click();

    const tags = panel.getByRole("list", { name: "タグで絞り込む" });

    await expect(async () => {
      const above = await getGap(filterToggle, tags);

      expect(above).toBeGreaterThan(0);
      expect(await getGap(tags, card)).toBeGreaterThan(above + 4);
    }).toPass({ timeout: 5_000 });
  } finally {
    server.close();
  }
});

test("同じ時代の年表で、並べる順のトグルの上下の間隔が揃う", async ({
  page,
}) => {
  const isMobile = getViewport(page).width < 768;
  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=america-kaitakushi",
  });

  try {
    const panel = isMobile
      ? page.getByTestId("detail-sheet")
      : page.locator("[data-series-panel]");
    const tabs = panel.locator(
      isMobile ? "[data-detail-tabs]" : "[data-mode-switch]",
    );

    if (isMobile) {
      await tabs.getByRole("button", { name: /同じ時代/ }).click();
    }

    await expectEvenGaps(
      tabs,
      panel.getByRole("group", { name: "並べる順" }),
      panel.getByTestId("zoomed-era-head").locator("> *").first(),
    );
  } finally {
    server.close();
  }
});
