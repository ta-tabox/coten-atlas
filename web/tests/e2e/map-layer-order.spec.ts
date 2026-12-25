/**
 * 地図へ足されたレイヤの順が、下から、選択中でない点・クラスター・選択中の点・選択中の輪になっているかを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 * 地図に重ねる画面の部品の `z-index` は持たず、`map-stacking.spec.ts` が見る。
 */

import type http from "node:http";
import { expect, type JSHandle, type Page, test } from "@playwright/test";
import { getMapInstance, type MapInstance } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import {
  CLUSTER_CIRCLE_LAYER,
  CLUSTER_COUNT_LAYER,
  CLUSTER_UNDERLAY_LAYER,
} from "@/lib/map/layers/cluster";
import { APPEAR_RING_LAYER } from "@/lib/map/layers/point-presence";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import {
  SERIES_CIRCLE_LAYER,
  SERIES_UNDERLAY_LAYER,
} from "@/lib/map/layers/shared";

/** 選択中でない点とクラスターのレイヤの id を、下から順に並べたもの。 */
const UNSELECTED_LAYER_IDS = [
  SERIES_UNDERLAY_LAYER.id,
  SERIES_CIRCLE_LAYER.id,
  APPEAR_RING_LAYER.id,
  CLUSTER_UNDERLAY_LAYER.id,
  CLUSTER_CIRCLE_LAYER.id,
  CLUSTER_COUNT_LAYER.id,
];

/** シリーズを描くレイヤの id を、下から順に並べたもの。 */
const EXPECTED_LAYER_IDS = [
  ...UNSELECTED_LAYER_IDS,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS.underlay,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
  SELECTED_SERIES_RING_LAYER.id,
];

let server: http.Server | undefined;

test.beforeEach(async ({ page }) => {
  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** 地図のレイヤのうち、シリーズを描くレイヤが下から `EXPECTED_LAYER_IDS` の順に揃うまで待ち、揃わなければ失敗する。 */
async function expectLayerOrder(map: JSHandle<MapInstance>): Promise<void> {
  await expect
    .poll(async () => {
      const ids = await map.evaluate((instance) =>
        instance.getStyle().layers.map(({ id }) => id),
      );

      return ids.filter((id) => EXPECTED_LAYER_IDS.includes(id));
    })
    .toEqual(EXPECTED_LAYER_IDS);
}

/** スマホの幅では、シリーズの一覧が見える段までシートを開く。 */
async function openList(page: Page): Promise<void> {
  if (getViewport(page).width < 768) {
    await page
      .getByTestId("bottom-sheet")
      .getByTestId("bottom-sheet-handle")
      .click();
  }
}

/** 地図に出ているシリーズの一覧の、`index` 番目の行を押して選択する。 */
async function selectSeriesAt(page: Page, index: number): Promise<void> {
  await page
    .getByRole("region", { name: /地図に出ているシリーズ/ })
    .locator("li button")
    .nth(index)
    .click();
  await expect(page).toHaveURL(/series=/);
}

/** 選択を解除する。 */
async function deselect(page: Page): Promise<void> {
  await page.getByRole("button", { name: "選択を解除" }).first().click();
  await expect(page).not.toHaveURL(/series=/);
}

test("シリーズを選ぶ・外す・選び直す・横断テーマのモードを出入りするのどの後でも、選択中の点と輪のレイヤがほかの点とクラスターより上にある", async ({
  page,
}) => {
  const map = await getMapInstance(page);
  const modeSwitch = page.locator("[data-mode-switch]");

  await expectLayerOrder(map);

  await openList(page);
  await selectSeriesAt(page, 0);
  await expectLayerOrder(map);

  await deselect(page);
  await expectLayerOrder(map);

  await selectSeriesAt(page, 1);
  await expectLayerOrder(map);

  await deselect(page);
  await modeSwitch.getByRole("button", { name: /横断テーマ/ }).click();
  await expect(page.locator("[data-cross-theme-veil]")).toBeVisible();
  await expectLayerOrder(map);

  await modeSwitch.getByRole("button", { name: /^地図/ }).click();
  await expect(page.locator("[data-cross-theme-veil]")).toHaveCount(0);
  await expectLayerOrder(map);
});

// 開発サーバーでは StrictMode が effect を実行し直して下のレイヤだけを足し直すが、配信物では起きないので、レイヤを外して足し直させる。
test("選択中でない点とクラスターのレイヤが後から足し直されても、選択中の点と輪のレイヤより下に入る", async ({
  page,
}) => {
  const map = await getMapInstance(page);

  await openList(page);
  await selectSeriesAt(page, 0);
  await expectLayerOrder(map);

  await map.evaluate((instance, ids) => {
    for (const id of ids) {
      instance.removeLayer(id);
    }
  }, UNSELECTED_LAYER_IDS);

  await expectLayerOrder(map);
});
