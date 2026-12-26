/**
 * 公開画面で一覧パネルの行を押す操作と地図の円を押す操作で、詳細カードが開くかと、選択中の一覧パネルに同じ時代の年表が出るかを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 *
 * 円の画面上の位置は、カメラ位置や地図の `padding` から計算せず、スクリーンショットの画素から探す。
 * 計算で求めると、初期のカメラ位置・`padding`・era スライダーの初期位置のどれかを変えた回に、押す位置が円から外れる。
 */

import type http from "node:http";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { findCirclePoint, getOnMapSeriesCards } from "@scripts/e2e";
import { exportRoot, openExport } from "@scripts/smoke";
import { MAP_COLORS } from "@/lib/map/layers/shared";

let server: http.Server | undefined;

/** 選択中の一覧パネルに出る、同じ時代の年表の区画を返す。 */
function contemporarySection(page: Page): Locator {
  return page.getByRole("region", { name: "同じ時代のシリーズ" });
}

test.beforeEach(async ({ page }, testInfo) => {
  // 操作の手順はデスクトップの幅の一覧パネルに合わせてあるので、デスクトップの条件でだけ回す。
  test.skip(
    testInfo.project.name !== "e2e-desktop",
    "スマホの幅でシートの一覧から選ぶ操作は mobile-sheet.spec.ts が見る",
  );

  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

test("一覧パネルでシリーズを押すと、そのシリーズの詳細カードが開き、一覧が同じ時代の年表に替わる", async ({
  page,
}) => {
  const cards = getOnMapSeriesCards(page);

  const card = cards.first();
  const label = (await card.textContent()) ?? "";

  await card.click();

  // 詳細カードの見出しはシリーズ名だけで、一覧の行はシリーズ名の後に年代を並べる。
  const cardTitle = page
    .getByRole("complementary")
    .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) })
    .getByRole("heading", { level: 2 });

  await expect(cardTitle).toBeVisible();

  const title = (await cardTitle.textContent()) ?? "";

  expect(title).not.toBe("");
  expect(label).toContain(title);
  await expect(cards).toHaveCount(0);
  await expect(contemporarySection(page)).toContainText(title);
});

test("タグで絞り込んでシリーズを選ぶと、タグの列が一文に、一覧が年表に替わり、選択を外すと元の絞り込みと一覧へ戻る", async ({
  page,
}) => {
  const tags = page.getByRole("list", { name: "タグで絞り込む" });
  const cards = getOnMapSeriesCards(page);
  const pausedNote = page.getByText(
    "タグの絞り込みは、選択を解除すると戻ります。",
  );

  // タグの列は、初めは閉じている。
  await page.getByRole("button", { name: "タグで絞り込む" }).click();
  await tags.locator("[aria-pressed]").first().click();
  await expect(tags.locator('[aria-pressed="true"]')).toHaveCount(1);

  const filteredTexts = await cards.allTextContents();

  await cards.first().click();
  await expect(pausedNote).toBeVisible();
  await expect(tags).toHaveCount(0);

  await expect(contemporarySection(page)).toBeVisible();

  await contemporarySection(page)
    .getByRole("button", { name: "選択を解除" })
    .click();
  await expect(contemporarySection(page)).toHaveCount(0);
  await expect(pausedNote).toHaveCount(0);
  await expect(tags.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(cards).toHaveText(filteredTexts);
});

test("年表を下まで読んでシリーズを押すと、選択がそのシリーズへ移り、並べる順のトグルと era の帯を残したまま、年表が先頭から出る", async ({
  page,
}) => {
  await getOnMapSeriesCards(page).first().click();

  const lastRow = contemporarySection(page).getByRole("listitem").last();

  await lastRow.scrollIntoViewIfNeeded();

  // 作り直された要素は属性を失うので、選択を移した後も属性が残れば、消えずに出続けたと分かる。
  const lasting = [
    contemporarySection(page).getByTestId("zoomed-era-window"),
    contemporarySection(page).getByRole("button", { name: "古い順" }),
  ];

  for (const element of lasting) {
    await element.evaluate((node) => node.setAttribute("data-lasting", ""));
  }

  const title =
    (await lastRow.locator("[data-timeline-title]").textContent()) ?? "";

  await lastRow.getByRole("button").click();

  await expect(
    page
      .getByRole("complementary")
      .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) })
      .getByRole("heading", { level: 2 }),
  ).toHaveText(title);
  await expect(
    contemporarySection(page).getByTestId("zoomed-era-window"),
  ).toBeInViewport();

  for (const element of lasting) {
    await expect(element).toHaveAttribute("data-lasting");
  }
});

test("地図の円を押すと、詳細カードが開く", async ({ page }) => {
  // 円は地図の load の後に描かれるので、見つかるまで撮り直す。
  const find = () =>
    findCirclePoint(page, {
      dotColor: MAP_COLORS.dot,
      searchTop: 0,
      order: "closest",
    });

  await expect.poll(find).not.toBeNull();

  const point = await find();

  if (point === null) {
    throw new Error("地図の円が見つからなかった");
  }

  await page.mouse.click(point.x, point.y);

  await expect(
    page.getByRole("button", { name: "詳細を閉じる" }),
  ).toBeVisible();
});

test("詳細カードを閉じると「詳細を開く」のボタンが残り、押すと同じシリーズの詳細カードが開き直す", async ({
  page,
}) => {
  const cards = getOnMapSeriesCards(page);
  const label = (await cards.first().textContent()) ?? "";

  await cards.filter({ hasText: label }).click();

  const card = page
    .getByRole("complementary")
    .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) });
  const title =
    (await card.getByRole("heading", { level: 2 }).textContent()) ?? "";

  await card.getByRole("button", { name: "詳細を閉じる" }).click();
  await expect(card).toHaveCount(0);

  await page.getByRole("button", { name: "詳細を開く" }).click();

  await expect(card.getByRole("heading", { level: 2 })).toHaveText(title);
});

test("年表の行にマウスを載せると、行の横棒と同じ位置に、選択中のシリーズの上端から縦の帯が出て、ほかの行は横棒だけが薄くなり、離すと帯が消える", async ({
  page,
}) => {
  await getOnMapSeriesCards(page).first().click();

  const section = contemporarySection(page);
  const rows = section.getByRole("listitem").getByRole("button");
  const bands = section.getByTestId("timeline-hover-band");
  // 帯は、行の後ろと、上端に留まる選択中のシリーズのカードの後ろに 1 本ずつあり、カードの後ろのほうを見る。
  const band = bands.last();

  await expect(bands).toHaveCount(0);

  await rows.nth(1).hover();

  await expect(band).toHaveCSS("opacity", "1");
  await expect(rows.nth(0)).toHaveCSS("opacity", "1");
  await expect(rows.nth(0).locator("[data-timeline-bar]")).toHaveCSS(
    "opacity",
    "0.45",
  );
  await expect(rows.nth(1).locator("[data-timeline-bar]")).toHaveCSS(
    "opacity",
    "1",
  );

  const bandBox = await band.boundingBox();
  const barBox = await rows.nth(1).locator("[data-timeline-bar]").boundingBox();

  const selectedCardBox = await section
    .locator("[data-selected-card]")
    .boundingBox();

  expect(bandBox?.x).toBeCloseTo(barBox?.x ?? Number.NaN, 0);
  expect(bandBox?.y).toBeCloseTo(selectedCardBox?.y ?? Number.NaN, 0);

  await page.mouse.move(0, 0);

  await expect(band).toHaveCSS("opacity", "0");
});

test("年表を下まで読み進めても、era の帯と目盛りと選択中のシリーズのカードがパネルの上に残り、カードの下に隠れ始めた行だけが薄くなる", async ({
  page,
}) => {
  await getOnMapSeriesCards(page).first().click();

  const section = contemporarySection(page);
  const card = section.locator("[data-selected-card]");
  const lastRow = section.getByRole("listitem").last();

  await lastRow.scrollIntoViewIfNeeded();
  await expect(section.getByRole("listitem").first()).not.toBeInViewport();

  for (const element of [
    section.getByTestId("zoomed-era-window"),
    section.getByTestId("zoomed-era-years"),
    card,
  ]) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }

  const cardBox = await card.boundingBox();
  const rowBox = await lastRow.boundingBox();

  expect(rowBox?.y).toBeGreaterThan(
    (cardBox?.y ?? Number.NaN) + (cardBox?.height ?? Number.NaN),
  );
  await expect(card).toHaveCSS("opacity", "1");
  await expect(lastRow).toHaveCSS("opacity", "1");

  await expect(
    section.locator("[data-timeline-row][data-clipping]").last(),
  ).toHaveCSS("opacity", "0.18");
});

test("詳細カードの「諸説あり」は、キーボードで注釈の文を開閉できる", async ({
  page,
}) => {
  // 初めの一覧は era スライダーの年代に絞られて老子・荘子の行を持たないので、URL で選ぶ。
  await page.goto(new URL("?series=roshi-soshi", page.url()).href);

  const button = page.getByRole("button", { name: "諸説あり" });
  const note = page.getByText(/^老子の生年は伝承の一つ/);

  await expect(page.getByText("苦県（伝承の生地）")).toBeVisible();
  await expect(note).toBeHidden();

  await button.press("Enter");
  await expect(note).toBeVisible();

  await button.press("Space");
  await expect(note).toBeHidden();
});
