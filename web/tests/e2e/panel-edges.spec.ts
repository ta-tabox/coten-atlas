/**
 * 一覧パネル（デスクトップの幅）と一覧のシート（スマホの幅）で、中身の左右の端が縦の一本の線に揃うかを、一覧がスクロールするときとしないときの両方で見る。
 * スクロールバーは `e2e-desktop` では場所を取り、スマホの条件では重なって出るので、両方の設定を通る。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 揃っていると見なす、端の位置の差の上限（px）。 */
const EDGE_TOLERANCE_PX = 1;

/** 端の位置を比べる要素を、左の端と右の端に分けて持つ。 */
type EdgeLocators = { left: Locator[]; right: Locator[] };

/** `locators` の要素の `side` の端の位置について、最大と最小の差（px）を返し、画面に無い要素があれば throw する。 */
async function getEdgeSpread(
  locators: Locator[],
  side: "left" | "right",
): Promise<number> {
  const positions = await Promise.all(
    locators.map(async (locator) => {
      const box = await locator.boundingBox();

      if (box === null) {
        throw new Error(`矩形を取れない: ${locator}`);
      }

      return side === "left" ? box.x : box.x + box.width;
    }),
  );

  return Math.max(...positions) - Math.min(...positions);
}

/** 左の端どうしと右の端どうしが揃うことを、現れる動きが終わるまで待って確かめる。 */
async function expectAligned({ left, right }: EdgeLocators): Promise<void> {
  await expect(async () => {
    expect(await getEdgeSpread(left, "left")).toBeLessThanOrEqual(
      EDGE_TOLERANCE_PX,
    );
    expect(await getEdgeSpread(right, "right")).toBeLessThanOrEqual(
      EDGE_TOLERANCE_PX,
    );
  }).toPass({ timeout: 5_000 });
}

/** `content` を囲むスクロールの枠が、縦にスクロールするかと、スクロールバーに空けた幅（px）を返し、枠が無ければ throw する。 */
function getScrollState(
  content: Locator,
): Promise<{ isScrollable: boolean; scrollbarPx: number }> {
  return content.evaluate((element) => {
    let frame = element.parentElement;

    while (frame !== null && getComputedStyle(frame).overflowY !== "auto") {
      frame = frame.parentElement;
    }

    if (frame === null) {
      throw new Error("スクロールの枠が無い");
    }

    return {
      isScrollable: frame.scrollHeight > frame.clientHeight,
      scrollbarPx: frame.offsetWidth - frame.clientWidth,
    };
  });
}

/** 一覧がスクロールするかが `isScrollable` になるまで、段と列の高さの動きを待つ。 */
async function expectScrollable(
  section: Locator,
  isScrollable: boolean,
): Promise<void> {
  await expect
    .poll(async () => (await getScrollState(section)).isScrollable)
    .toBe(isScrollable);
}

/** タグの列を開き、該当するシリーズが最も少ない末尾のタグを選んで、一覧をスクロールしない長さにする。 */
async function filterToShortList(page: Page): Promise<void> {
  await page.locator('[data-tag-filter-toggle="text"]').click();
  await page
    .getByRole("list", { name: "タグで絞り込む" })
    .getByRole("button")
    .last()
    .click();
}

test("デスクトップの幅で、見出し・モードのタブ・タグの行・一覧のカード・年表の左右の端が揃う", async ({
  page,
}) => {
  test.skip(getViewport(page).width < 768, "一覧パネルはデスクトップの幅だけ");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const heading = page.getByRole("heading", {
      name: "コテンラジオのシリーズ",
    });
    const collapseButton = page.getByRole("button", { name: "一覧を閉じる" });
    const tabs = page.locator("[data-mode-switch]");
    const filterToggle = page.locator('[data-tag-filter-toggle="text"]');
    const section = page.locator('[data-section="on-map"]');
    const card = section.getByRole("button").first();

    await expectScrollable(section, true);
    expect((await getScrollState(section)).scrollbarPx).toBeGreaterThan(0);
    await expectAligned({
      left: [heading, tabs, filterToggle, card],
      right: [collapseButton, tabs, card],
    });

    await filterToShortList(page);
    await expectScrollable(section, false);
    await expectAligned({
      left: [
        heading,
        tabs,
        filterToggle,
        page.getByRole("list", { name: "タグで絞り込む" }),
        card,
      ],
      right: [
        collapseButton,
        tabs,
        page.locator('[data-tag-filter-clear="plain"]'),
        card,
      ],
    });

    await card.click();

    const timeline = page.getByTestId("zoomed-era-slider");
    const selectedCard = page.locator("[data-selected-card]");

    await expect(selectedCard).toBeVisible();
    await expectAligned({
      left: [heading, tabs, timeline, selectedCard],
      right: [collapseButton, tabs, timeline, selectedCard],
    });
  } finally {
    server.close();
  }
});

test("スマホの幅で、モードのタブ・era スライダー・タグの行・一覧のカードの左右の端が揃う", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const sheet = page.getByTestId("bottom-sheet");
    const tabs = sheet.locator("[data-mode-switch]");
    const eraSlider = sheet.getByTestId("era-slider");
    const filterToggle = sheet.locator('[data-tag-filter-toggle="text"]');
    const section = sheet.locator('[data-section="on-map"]');
    const card = section.getByRole("button").first();

    await expectAligned({
      left: [tabs, eraSlider],
      right: [sheet.locator('[data-tag-filter-toggle="compact"]'), eraSlider],
    });

    await sheet.getByTestId("bottom-sheet-handle").click();
    await expectScrollable(section, true);
    expect((await getScrollState(section)).scrollbarPx).toBe(0);

    const restoreButton = sheet.getByRole("button", { name: /^時代を変える/ });

    await expectAligned({
      left: [tabs, filterToggle, card],
      right: [restoreButton, card],
    });

    await filterToShortList(page);
    await expectScrollable(section, false);
    await expectAligned({
      left: [
        tabs,
        filterToggle,
        sheet.getByRole("list", { name: "タグで絞り込む" }),
        card,
      ],
      right: [
        restoreButton,
        sheet.locator('[data-tag-filter-clear="plain"]'),
        card,
      ],
    });
  } finally {
    server.close();
  }
});
