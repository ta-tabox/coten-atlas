/**
 * 一覧パネルと詳細カード（デスクトップの幅）と、一覧と詳細のシート（スマホの幅）で、中身の左右の端が縦の一本の線に揃うかを、一覧がスクロールするときとしないときの両方で見る。
 * スクロールバーは `e2e-desktop` では場所を取り、スマホの条件では重なって出るので、両方の設定を通る。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { getOnMapSeriesCards, hasRunningMotion } from "@scripts/e2e";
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

/**
 * 左の端どうしと右の端どうしの差が `EDGE_TOLERANCE_PX` 以下であることを確かめる。
 * 現れるときの CSS のアニメーションの途中では端がずれるので、差が収まるまで測り直し、5 秒たっても収まらなければ throw する。
 */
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
    const frame = element.closest<HTMLElement>("[data-scroll-frame]");

    if (frame === null) {
      throw new Error("スクロールの枠が無い");
    }

    return {
      isScrollable: frame.scrollHeight > frame.clientHeight,
      scrollbarPx: frame.offsetWidth - frame.clientWidth,
    };
  });
}

/**
 * `content` を囲むスクロールの枠が縦にスクロールするかが、`isScrollable` と同じであることを確かめる。
 * シートとタグの列の高さは CSS のトランジションで変わるので、同じになるまで測り直し、5 秒たっても同じにならなければ throw する。
 * 絞り込みで外れたカードに当たるとスクロールの枠が見つからないので、そのときも測り直す。
 */
async function expectScrollable(
  content: Locator,
  isScrollable: boolean,
): Promise<void> {
  await expect(async () => {
    expect((await getScrollState(content)).isScrollable).toBe(isScrollable);
  }).toPass({ timeout: 5_000 });
}

/**
 * 終わりのある CSS の動きがすべて止まるまで待ち、5 秒たっても止まらなければ throw する。
 * シートは目標の高さを越えた所で一度止まってから戻るので、Playwright の `click` が待つだけでは、押す途中で要素がずれて click が届かないことがある。
 */
async function waitForMotionEnd(page: Page): Promise<void> {
  await expect.poll(() => hasRunningMotion(page)).toBe(false);
}

/**
 * タグの列を開いて末尾のタグを選び、一覧をスクロールしない長さにする。
 * タグは該当するシリーズの多い順に並ぶので、末尾のタグが一覧を最も短くする。
 */
async function filterToShortList(page: Page): Promise<void> {
  await waitForMotionEnd(page);
  await page.locator('[data-tag-filter-toggle="text"]').click();
  await waitForMotionEnd(page);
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
    const card = getOnMapSeriesCards(page).first();

    await expectScrollable(card, true);
    expect((await getScrollState(card)).scrollbarPx).toBeGreaterThan(0);
    await expectAligned({
      left: [heading, tabs, filterToggle, card],
      right: [collapseButton, tabs, card],
    });

    await filterToShortList(page);
    await expectScrollable(card, false);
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

test("デスクトップの幅の詳細カードで、題名と閉じるボタンの端が、エピソードの行の端と揃う", async ({
  page,
}) => {
  test.skip(getViewport(page).width < 768, "詳細カードはデスクトップの幅だけ");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    await getOnMapSeriesCards(page).first().click();

    const closeButton = page.getByRole("button", { name: "詳細を閉じる" });
    const card = page.getByRole("complementary").filter({ has: closeButton });
    const title = card.getByRole("heading", { level: 2 });
    const episode = card
      .locator("[data-scroll-frame]")
      .getByRole("listitem")
      .first();

    await expect(episode).toBeVisible();
    expect((await getScrollState(episode)).scrollbarPx).toBeGreaterThan(0);
    await expectAligned({
      left: [title, episode],
      right: [closeButton, episode],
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
    const card = getOnMapSeriesCards(sheet).first();

    await expectAligned({
      left: [tabs, eraSlider],
      right: [sheet.locator('[data-tag-filter-toggle="compact"]'), eraSlider],
    });

    await sheet.getByTestId("bottom-sheet-handle").click();
    await expectScrollable(card, true);
    expect((await getScrollState(card)).scrollbarPx).toBe(0);

    const restoreButton = sheet.getByRole("button", { name: /^時代を変える/ });

    await expectAligned({
      left: [tabs, filterToggle, card],
      right: [restoreButton, card],
    });

    await filterToShortList(page);
    await expectScrollable(card, false);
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

test("スマホの幅の詳細のシートで、中身の左右の端が揃い、スクロールの枠はシートの右端まで届く", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=america-kaitakushi",
  });

  try {
    const sheet = page.getByTestId("detail-sheet");
    const closeButton = sheet.getByRole("button", { name: "選択を解除" });
    const tabs = sheet.locator("[data-detail-tabs]");
    const episode = sheet.locator("ol > li").first();

    await expectAligned({
      left: [sheet.getByRole("heading", { level: 2 }), tabs, episode],
      right: [closeButton, tabs, episode],
    });
    // 枠が中身の右端で終わると、重なって出るスクロールバーがカードにかぶる。
    await expectAligned({
      left: [sheet, sheet.locator("[data-sheet-scroll]")],
      right: [sheet, sheet.locator("[data-sheet-scroll]")],
    });
  } finally {
    server.close();
  }
});
