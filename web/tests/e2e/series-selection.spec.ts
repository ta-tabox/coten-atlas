/**
 * 公開画面で一覧パネルの行を押す操作と地図の円を押す操作で、詳細カードが開くかを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 *
 * 円の画面上の位置は、カメラ位置や地図の `padding` から計算せず、スクリーンショットの画素から探す。
 * 計算で求めると、初期のカメラ位置・`padding`・era スライダーの初期位置のどれかを変えた回に、押す位置が円から外れる。
 */

import type http from "node:http";
import { expect, test } from "@playwright/test";
import { findCirclePoint } from "@scripts/e2e";
import { exportRoot, openExport } from "@scripts/smoke";
import { MAP_COLORS } from "@/lib/map/layers/shared";

let server: http.Server | undefined;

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

test("一覧パネルでシリーズを押すと、そのシリーズの詳細カードが開き、行が選択中になる", async ({
  page,
}) => {
  const items = page
    .getByRole("region", { name: /^地図に出ているシリーズ/ })
    .getByRole("listitem");

  // 選ぶとカレントウィンドウが選んだシリーズの期間になって一覧が並び替わるので、押す前の先頭の行を文字で指し直す。
  const label = (await items.first().textContent()) ?? "";
  const item = items.filter({ hasText: label }).getByRole("button");

  await item.click();

  // 詳細カードの見出しはシリーズ名だけで、一覧の行はシリーズ名の後に年代を並べる。
  const cardTitle = page
    .getByRole("complementary")
    .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) })
    .getByRole("heading", { level: 2 });

  await expect(cardTitle).toBeVisible();

  const title = (await cardTitle.textContent()) ?? "";

  expect(title).not.toBe("");
  await expect(item).toContainText(title);
  await expect(item).toHaveAttribute("aria-current", "true");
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
  const items = page
    .getByRole("region", { name: /^地図に出ているシリーズ/ })
    .getByRole("listitem");
  const label = (await items.first().textContent()) ?? "";

  await items.filter({ hasText: label }).getByRole("button").click();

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
