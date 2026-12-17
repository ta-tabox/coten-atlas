/**
 * スマホの幅で、ヘッダーのすぐ下のクラスターを押したとき、候補の一覧の吹き出しが画面の内側に収まり、行を押してシリーズを選べるかを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 *
 * クラスターの位置はカメラ位置から計算せず、スクリーンショットの画素から探す。
 * 吹き出しは地図の移動で代表点を追うので、押した直後の毎フレームの位置を見る。
 */

import type http from "node:http";
import { expect, type Page, test } from "@playwright/test";
import { findCirclePoint, type ScreenPoint } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import { HEADER_HEIGHT_PX } from "@/components/screen/panel-layout";

/** 出典表記の行に重ならないよう、クラスターを探して押す範囲の上端（px）。 */
const SEARCH_TOP_PX = 100;

/** クラスターを押す位置を、見つけた最上部の画素から下へずらす距離（px）。 */
const CLUSTER_CORE_OFFSET_PX = 8;

/** クラスターをヘッダーの下のこの高さまで寄せて押す（px）。 */
const CLUSTER_TARGET_Y_PX = 140;

let server: http.Server | undefined;

test.beforeEach(async ({ page }) => {
  test.skip(getViewport(page).width >= 768, "スマホの幅だけで見る");

  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** `SEARCH_TOP_PX` より下で、地図の canvas が最前面にある円のうち最も上のものの位置を返す。 */
function findTopmostCircle(page: Page): Promise<ScreenPoint | null> {
  return findCirclePoint(page, { searchTop: SEARCH_TOP_PX, order: "topmost" });
}

/** 地図の空いた位置を `from` から `to` へドラッグして、地図を動かす。 */
async function dragMap(
  page: Page,
  from: ScreenPoint,
  to: ScreenPoint,
): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

test("ヘッダーのすぐ下のクラスターを押すと、吹き出しが押した直後から常にヘッダーとシートの間に収まり、行を押してシリーズを選べる", async ({
  page,
}) => {
  const size = getViewport(page);

  // 重なる代表点がある era へ移し、地図の動きが落ち着くのを待つ。
  await page.getByText("古代", { exact: true }).click();
  await expect.poll(() => findTopmostCircle(page)).not.toBeNull();

  // 地図の動きが落ち着くのを待ってから撮り直すので、寄せ切れなかったときは測り直して、届くまで繰り返す。
  let cluster: ScreenPoint | null = null;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    await page.waitForTimeout(800);
    cluster = await findTopmostCircle(page);

    // 円の右の空いた位置を掴んで動かす。
    // 見えなくなっていれば、出典表記より上へ寄りすぎたとみなして下げる。
    const grabY = (cluster?.y ?? SEARCH_TOP_PX) + 200;
    const shift =
      cluster === null ? -CLUSTER_TARGET_Y_PX : cluster.y - CLUSTER_TARGET_Y_PX;

    if (cluster !== null && Math.abs(shift) < 10) {
      break;
    }

    await dragMap(
      page,
      { x: size.width - 30, y: grabY },
      { x: size.width - 30, y: grabY - shift },
    );
  }

  if (cluster === null || Math.abs(cluster.y - CLUSTER_TARGET_Y_PX) >= 10) {
    throw new Error("クラスターをヘッダーの下へ寄せられなかった");
  }

  const sheetTop = (await page.getByTestId("bottom-sheet").boundingBox())?.y;

  if (sheetTop === undefined) {
    throw new Error("シートの位置を取れなかった");
  }

  // 押す前に、押した後の毎フレームの吹き出しの矩形を集めはじめる。
  await page.evaluate(() => {
    const samples: { top: number; bottom: number }[] = [];

    Object.assign(window, { cardSamples: samples });

    function sample(): void {
      const card = document.querySelector(
        "aside[aria-label='重なっているシリーズ']",
      );

      if (card !== null) {
        const { top, bottom } = card.getBoundingClientRect();

        samples.push({ top, bottom });
      }

      requestAnimationFrame(sample);
    }

    requestAnimationFrame(sample);
  });

  await page.mouse.click(cluster.x, cluster.y + CLUSTER_CORE_OFFSET_PX);

  const card = page.getByRole("complementary", {
    name: "重なっているシリーズ",
  });

  await expect(card).toBeVisible();
  await page.waitForTimeout(1000);

  const samples = await page.evaluate(
    () =>
      (window as unknown as { cardSamples: { top: number; bottom: number }[] })
        .cardSamples,
  );

  expect(samples.length).toBeGreaterThan(0);

  for (const { top, bottom } of samples) {
    expect(top).toBeGreaterThanOrEqual(HEADER_HEIGHT_PX - 1);
    expect(bottom).toBeLessThanOrEqual(sheetTop + 1);
  }

  const row = card.getByRole("button").first();
  const title = (await row.textContent()) ?? "";

  await row.click();
  await expect(card).toHaveCount(0);
  await expect(
    page.getByTestId("bottom-sheet").getByText(title.slice(0, 3)).first(),
  ).toBeVisible();
});
