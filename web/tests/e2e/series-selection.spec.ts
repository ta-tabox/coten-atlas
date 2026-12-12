/**
 * 公開画面で一覧パネルの行を押す操作と地図の円を押す操作で、詳細カードが開くかを見る。
 * 選択中の代表点を詳細カードより左へ寄せる地図の視野の右の余白（`DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX`）が、開いた詳細カードの実際の位置と合っているかも、ここで見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 *
 * 円の画面上の位置は、カメラ位置や地図の `padding` から計算せず、スクリーンショットの画素から探す。
 * 計算で求めると、初期のカメラ位置・`padding`・era スライダーの初期位置のどれかを変えた回に、押す位置が円から外れる。
 */

import type http from "node:http";
import { expect, type Page, test } from "@playwright/test";
import { exportRoot, openExport, viewportOf } from "@scripts/smoke";
import { DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX } from "@/components/screen/panel-layout";
import { MAP_COLORS } from "@/lib/map/layers/shared";

/**
 * 円の色とみなす画素の、`MAP_COLORS.dot` からの RGB の差の和の上限。
 *
 * 円は窓との重なりで薄く描かれて地の色と混ざるので、ちょうど同じ色の画素だけを探すと見つからないことがある。
 */
const DOT_COLOR_TOLERANCE = 60;

/** CSS ピクセルで表した、ページの中の一点。 */
type Point = { x: number; y: number };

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

/**
 * 地図の円が描かれていて、地図の canvas が最前面にある画面上の位置を返す。
 * 円が描かれていないか、どの円も一覧パネルや詳細カードの下にあれば null を返す。
 */
async function findCirclePoint(page: Page): Promise<Point | null> {
  // 地図の上に重なる要素を隠して撮り、画素の色を canvas の色だけにする。
  const screenshot = await page.screenshot({
    style:
      ".maplibregl-map > :not(.maplibregl-canvas-container) { visibility: hidden !important; }",
  });

  return page.evaluate(
    async ({ base64, dotColor, tolerance }) => {
      const response = await fetch(`data:image/png;base64,${base64}`);
      const bitmap = await createImageBitmap(await response.blob());
      const context = new OffscreenCanvas(
        bitmap.width,
        bitmap.height,
      ).getContext("2d");

      if (context === null) {
        throw new Error(
          "スクリーンショットを読む 2d の context を作れなかった",
        );
      }

      context.drawImage(bitmap, 0, 0);

      const { data, width } = context.getImageData(
        0,
        0,
        bitmap.width,
        bitmap.height,
      );
      // スクリーンショットは端末の画素比で撮られるので、CSS ピクセルへ戻す比を持つ。
      const scale = width / window.innerWidth;
      const dot = [1, 3, 5].map((start) =>
        Number.parseInt(dotColor.slice(start, start + 2), 16),
      );

      // 地名の文字のような濃い画素を押さないよう、背景から遠い画素でなく、円の色に近い画素を探す。
      const candidates = Array.from(
        { length: data.length / 4 },
        (_, pixel) => ({
          pixel,
          distance: dot.reduce(
            (sum, channel, index) =>
              sum + Math.abs(channel - data[pixel * 4 + index]),
            0,
          ),
        }),
      )
        .filter((candidate) => candidate.distance < tolerance)
        .sort((a, b) => a.distance - b.distance);

      // 押すときは重なる要素を隠さないので、その下の円は候補から除く。
      const mapCanvas = document.querySelector("canvas.maplibregl-canvas");

      for (const { pixel } of candidates) {
        const point = {
          x: (pixel % width) / scale,
          y: Math.floor(pixel / width) / scale,
        };

        if (document.elementFromPoint(point.x, point.y) === mapCanvas) {
          return point;
        }
      }

      return null;
    },
    {
      base64: screenshot.toString("base64"),
      dotColor: MAP_COLORS.dot,
      tolerance: DOT_COLOR_TOLERANCE,
    },
  );
}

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

test("詳細カードの左端は、地図の視野の右の余白の幅だけ画面の右端から離れている", async ({
  page,
}) => {
  await page
    .getByRole("region", { name: /^地図に出ているシリーズ/ })
    .getByRole("listitem")
    .first()
    .getByRole("button")
    .click();

  const card = page
    .getByRole("complementary")
    .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) });
  const { width } = viewportOf(page);

  // 詳細カードは右上の角から広がって現れるので、広がり終えて左端が止まるまで測り直す。
  await expect
    .poll(async () => (await card.boundingBox())?.x)
    .toBeCloseTo(width - DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX, 0);
});

test("地図の円を押すと、詳細カードが開く", async ({ page }) => {
  // 円は地図の load の後に描かれるので、見つかるまで撮り直す。
  await expect.poll(() => findCirclePoint(page)).not.toBeNull();

  const point = await findCirclePoint(page);

  if (point === null) {
    throw new Error("地図の円が見つからなかった");
  }

  await page.mouse.click(point.x, point.y);

  await expect(
    page.getByRole("button", { name: "詳細を閉じる" }),
  ).toBeVisible();
});
