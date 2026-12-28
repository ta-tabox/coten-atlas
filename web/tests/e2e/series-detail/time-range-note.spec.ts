/**
 * 詳細の年代の「諸説あり」か ⓘ を押すと開く注釈の吹き出しの、開閉の操作と、位置と、年代の行を動かさないことを、デスクトップとスマホの幅で見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 * シートの段との組み合わせは `tests/e2e/bottom-sheet/mobile-sheet.spec.ts` が見る。
 */

import type http from "node:http";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { waitForMotionEnd } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";

/** 矢印とアイコンの中心のずれと、動かない要素の位置のずれを許す幅（px）。 */
const TOLERANCE_PX = 1;

let server: http.Server | undefined;

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** シリーズ `seriesId` を選んだ状態で画面を開き、エピソードの 1 件目が出て、詳細が動き終わるまで待つ。 */
async function openSeries(page: Page, seriesId: string): Promise<void> {
  server?.close();
  server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${seriesId}`,
  });
  await expect(firstEpisode(page)).toBeVisible();
  await waitForMotionEnd(page);
}

/** 年代の注釈を開くボタンを、文字のあるものもアイコンだけのものも返す。 */
function noteButton(page: Page): Locator {
  return page.getByRole("button", { name: /^(諸説あり|年代の説明)$/ });
}

/** 注釈の吹き出しを返す。 */
function noteBubble(page: Page): Locator {
  return page.locator("[data-time-range-note]");
}

/** エピソードの 1 件目の行を返す。 */
function firstEpisode(page: Page): Locator {
  return page.locator("li:has([data-listen-popover])").first();
}

/** 年代の文字（`period`）を持つ、年代と地名の行を返す。 */
function periodRow(page: Page, period: string): Locator {
  return page.locator("p").filter({ hasText: period });
}

/** CSS の動きが止まるのを待って、`locator` の画面上の矩形を返し、要素が描かれていなければ throw する。 */
async function getRestingRect(locator: Locator) {
  await waitForMotionEnd(locator.page());

  const rect = await locator.boundingBox();

  if (rect === null) {
    throw new Error("矩形を測る要素が描かれていない");
  }

  return rect;
}

test("「諸説あり」を押すと注釈が開き、もう一度押す・外を押す・Esc のどれでも閉じる", async ({
  page,
}) => {
  await openSeries(page, "roshi-soshi");

  const button = noteButton(page);
  const note = noteBubble(page);
  const closings = [
    () => button.click(),
    // ヘッダーの題とリンクの間は、押しても選択とシートの段を変えない。
    () => page.mouse.click(getViewport(page).width / 2, 8),
    () => page.keyboard.press("Escape"),
  ];

  await expect(note).toBeHidden();

  for (const close of closings) {
    await button.click();
    await expect(note).toBeVisible();
    await expect(note).toHaveText(
      "老子は実在に定説がなく、前571年は生年の説の一つです。荘子も生没年は不詳で、前286年は没年の説の一つです。",
    );
    await expect(button).toHaveAttribute("aria-expanded", "true");

    await close();
    await expect(note).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
  }

  // 注釈を閉じる操作で、選んだシリーズまで外れない。
  await expect(button).toBeVisible();
});

test("開いた注釈は、文の上を押しても × を押しても閉じ、押下が後ろへ届かずシートの高さも選択も変わらない", async ({
  page,
}) => {
  await openSeries(page, "roshi-soshi");

  const note = noteBubble(page);
  const episodeBefore = await getRestingRect(firstEpisode(page));

  const closings = [
    async () => {
      const rect = await getRestingRect(note);

      await page.mouse.click(rect.x + 40, rect.y + rect.height / 2);
    },
    () => page.getByRole("button", { name: "注釈を閉じる" }).click(),
  ];

  for (const close of closings) {
    await noteButton(page).click();
    await expect(note).toBeVisible();
    await close();

    await expect(note).toBeHidden();
    expect(await getRestingRect(firstEpisode(page))).toEqual(episodeBefore);
  }
});

test("切腹の詳細は「諸説あり」を出さず、「年代の説明」と名乗る ⓘ を押すと注釈の文が見える", async ({
  page,
}) => {
  await openSeries(page, "seppuku");

  const button = page.getByRole("button", { name: "年代の説明" });

  await expect(button).toBeVisible();
  await expect(page.getByText("諸説あり")).toHaveCount(0);
  await expect(noteBubble(page)).toBeHidden();

  await button.click();
  await expect(noteBubble(page)).toBeVisible();
  await expect(noteBubble(page)).toContainText("藤原保輔の事例の年");
});

test("アイコンだけのボタンは、アイコンの外側の、地名に重なる所を押しても注釈が開く", async ({
  page,
}) => {
  await openSeries(page, "seppuku");

  const icon = await getRestingRect(noteButton(page).locator("svg"));

  await page.mouse.click(icon.x + icon.width + 8, icon.y + icon.height / 2);
  await expect(noteBubble(page)).toBeVisible();
});

test("「諸説あり」は、キーボードで注釈を開閉でき、別の操作へ移ると閉じる", async ({
  page,
}) => {
  await openSeries(page, "roshi-soshi");

  const button = noteButton(page);
  const note = noteBubble(page);

  await button.press("Enter");
  await expect(note).toBeVisible();

  await button.press("Space");
  await expect(note).toBeHidden();

  const closeButton = page.getByRole("button", { name: "注釈を閉じる" });

  await button.press("Enter");
  await closeButton.focus();
  await expect(note).toBeVisible();
  await closeButton.press("Enter");
  await expect(note).toBeHidden();
  await expect(button).toBeFocused();

  await button.press("Enter");
  await expect(note).toBeVisible();
  await firstEpisode(page).getByRole("button").focus();
  await expect(note).toBeHidden();
});

for (const seriesId of [
  "roshi-soshi",
  "murasaki-shikibu",
  "gilgamesh",
  "seppuku",
  "shukyokaikaku",
]) {
  test(`${seriesId} の注釈は、矢印がアイコンの真下に来て、画面の左右からはみ出さず、下の要素を動かさない`, async ({
    page,
  }) => {
    await openSeries(page, seriesId);

    const episodeBefore = await getRestingRect(firstEpisode(page));

    await noteButton(page).click();
    await expect(noteBubble(page)).toBeVisible();

    const bubble = await getRestingRect(noteBubble(page));
    const arrow = await getRestingRect(page.locator("[data-note-arrow]"));
    const icon = await getRestingRect(noteButton(page).locator("svg"));

    expect(
      Math.abs(arrow.x + arrow.width / 2 - (icon.x + icon.width / 2)),
      "矢印とアイコンの中心のずれ",
    ).toBeLessThanOrEqual(TOLERANCE_PX);
    expect(arrow.y, "矢印の先").toBeGreaterThanOrEqual(icon.y + icon.height);
    expect(bubble.x).toBeGreaterThanOrEqual(0);
    expect(bubble.x + bubble.width).toBeLessThanOrEqual(
      getViewport(page).width,
    );
    expect(await getRestingRect(firstEpisode(page))).toEqual(episodeBefore);
  });
}

test("画面の右端の近くで開いた吹き出しは、本体だけが内側へずれ、矢印はアイコンを指したままになる", async ({
  page,
}) => {
  await openSeries(page, "roshi-soshi");

  // どのシリーズの年代も画面の端に届かないので、行を右へ寄せて端の近くを作る。
  await periodRow(page, "前571年").evaluate((row) => {
    const right = row.querySelector("svg")?.getBoundingClientRect().right ?? 0;

    row.style.translate = `${document.documentElement.clientWidth - right - 40}px 0`;
  });
  // スマホの幅では行の右端がシートの外に切れるので、位置を探さずにボタンへ直に送る。
  await noteButton(page).press("Enter");
  await expect(noteBubble(page)).toBeVisible();

  const bubble = await getRestingRect(noteBubble(page));
  const arrow = await getRestingRect(page.locator("[data-note-arrow]"));
  const icon = await getRestingRect(noteButton(page).locator("svg"));

  expect(bubble.x + bubble.width).toBeLessThanOrEqual(getViewport(page).width);
  expect(
    Math.abs(arrow.x + arrow.width / 2 - (icon.x + icon.width / 2)),
  ).toBeLessThanOrEqual(TOLERANCE_PX);
});

test("年代の行の高さは、「諸説あり」でも ⓘ だけでも注釈の無いシリーズと変わらず、地名の長いオスマン帝国でも 1 行に収まる", async ({
  page,
}) => {
  await openSeries(page, "chinggis-khan");
  await expect(noteButton(page)).toHaveCount(0);

  const plainRow = await getRestingRect(periodRow(page, "1162年頃〜1227年"));

  for (const { seriesId, period, place } of [
    {
      seriesId: "roshi-soshi",
      period: "前571年〜前286年",
      place: "苦県（伝承地）",
    },
    {
      seriesId: "osman-teikoku",
      period: "1299年〜1922年",
      place: "コンスタンティノープル",
    },
    { seriesId: "seppuku", period: "988年〜1868年", place: "江戸" },
  ]) {
    await openSeries(page, seriesId);

    const notedRow = await getRestingRect(periodRow(page, period));

    await expect(periodRow(page, period).getByText(place)).toBeVisible();
    expect(
      Math.abs(notedRow.height - plainRow.height),
      `${seriesId} の年代の行の高さの差`,
    ).toBeLessThanOrEqual(TOLERANCE_PX);
  }
});

test("幅 375px のスマホでも、地名の長いオスマン帝国の年代の行が 1 行に収まる", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "スマホの幅だけで見る");

  await page.setViewportSize({ width: 375, height: 740 });
  await openSeries(page, "osman-teikoku");

  const row = periodRow(page, "1299年〜1922年");
  const period = await getRestingRect(row.getByText("1299年〜1922年"));
  const place = await getRestingRect(row.getByText("コンスタンティノープル"));

  expect(place.y).toBeLessThan(period.y + period.height);
});
