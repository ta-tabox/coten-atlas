/**
 * 同じ時代の年表のカードを指すと、地図の対応する点かクラスターだけが大きくなり、指すのをやめると元へ戻るかを、地図の feature-state で見る。
 * 大きさの移り変わりと、動きを減らす設定での動きは `use-point-highlight.test.ts` が見る。
 */

import type http from "node:http";
import { expect, type JSHandle, type Page, test } from "@playwright/test";
import { getMapInstance, type MapInstance } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import {
  CLUSTER_CIRCLE_LAYER,
  CLUSTER_SOURCE_ID,
} from "@/lib/map/layers/cluster";
import { HIGHLIGHT_SCALE_STATE } from "@/lib/map/layers/point-highlight";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import { SERIES_CIRCLE_LAYER, SERIES_SOURCE_ID } from "@/lib/map/layers/shared";

/** 選ぶと、単独の点のシリーズとクラスターに入るシリーズの両方が年表に並ぶシリーズの id。 */
const SERIES_ID = "osman-teikoku";

/** 単独の点で描かれるシリーズの題名と、代表点の id。 */
const SINGLE = { title: "ウクライナとロシア", locusId: "kyiv" };

/** クラスターに入るシリーズの題名と、代表点の id。 */
const CLUSTERED = { title: "フランス革命", locusId: "paris" };

let server: http.Server | undefined;

test.beforeEach(async ({ page }) => {
  test.skip(getViewport(page).width < 768, "年表と地図が並ぶ PC の幅だけ");
  server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${SERIES_ID}`,
  });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** 同じ時代の年表のうち、`title` のシリーズのカードを返す。 */
function getCard(page: Page, title: string) {
  return page
    .getByRole("list", { name: "同じ時代のシリーズ" })
    .getByRole("button")
    .filter({ has: page.getByText(title, { exact: true }) });
}

/** 地図で目立たせている点とクラスターを、`<source>/<id>` の配列で返す。 */
function listHighlighted(map: JSHandle<MapInstance>): Promise<string[]> {
  return map.evaluate(
    (instance, { layers, state }) => [
      // 地図は世界を横に繰り返すので、同じ点が何度も返る。
      ...new Set(
        instance
          .queryRenderedFeatures({ layers })
          .filter((feature) => feature.state[state] !== undefined)
          .map(({ source, id }) => `${source}/${id}`),
      ),
    ],
    {
      layers: [
        SERIES_CIRCLE_LAYER.id,
        CLUSTER_CIRCLE_LAYER.id,
        SELECTED_ABOVE_CLUSTER_LAYER_IDS.core,
      ],
      state: HIGHLIGHT_SCALE_STATE,
    },
  );
}

/** 地図の中心と拡大率を返す。 */
function readCamera(map: JSHandle<MapInstance>) {
  return map.evaluate((instance) => ({
    center: instance.getCenter(),
    zoom: instance.getZoom(),
  }));
}

test("カードにマウスを載せると、対応する点かクラスターだけが目立ち、離すと戻り、地図の位置と選択は変わらない", async ({
  page,
}) => {
  const map = await getMapInstance(page);
  const camera = await readCamera(map);
  const url = page.url();

  await getCard(page, SINGLE.title).hover();
  await expect
    .poll(() => listHighlighted(map))
    .toEqual([`${SERIES_SOURCE_ID}/${SINGLE.locusId}`]);

  await getCard(page, CLUSTERED.title).hover();
  await expect
    .poll(() => listHighlighted(map))
    .toEqual([
      expect.stringMatching(
        new RegExp(`^${CLUSTER_SOURCE_ID}/.*\\b${CLUSTERED.locusId}\\b`),
      ),
    ]);

  await page.mouse.move(0, 0);
  await expect.poll(() => listHighlighted(map)).toEqual([]);

  expect(await readCamera(map)).toEqual(camera);
  expect(page.url()).toBe(url);
});

test("カードを押して選択が移った後に、目立つ点が残らない", async ({ page }) => {
  const map = await getMapInstance(page);
  const card = getCard(page, SINGLE.title);

  await card.hover();
  await expect.poll(() => listHighlighted(map)).toHaveLength(1);

  await card.click();
  // 押した後にマウスの下へ来た別の行を指さないよう、マウスを年表の外へ出す。
  await page.mouse.move(0, 0);
  await expect(page).not.toHaveURL(new RegExp(SERIES_ID));
  await expect.poll(() => listHighlighted(map)).toEqual([]);
});

test("キーボードでカードを選ぶと、対応する点が目立って期間の帯も出て、フォーカスが年表から出ると戻る", async ({
  page,
}) => {
  const map = await getMapInstance(page);
  const card = getCard(page, SINGLE.title);
  const band = page.getByTestId("timeline-highlight-band").last();

  // `focus()` だけではブラウザがキーボードの操作と見なさないことがあるので、Tab で隣の行へ移って戻る。
  await card.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");

  await expect(card).toBeFocused();
  await expect
    .poll(() => listHighlighted(map))
    .toEqual([`${SERIES_SOURCE_ID}/${SINGLE.locusId}`]);
  await expect(band).toHaveAttribute("data-visible", "true");

  await card.blur();

  await expect.poll(() => listHighlighted(map)).toEqual([]);
  await expect(band).toHaveAttribute("data-visible", "false");
});
