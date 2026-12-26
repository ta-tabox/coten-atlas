/**
 * 地図の上の拡大・縮小・北を上に戻すボタンが、地図を動かすことと、ほかの部品と重ならない位置に出ることを見る。
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 */

import type http from "node:http";
import {
  expect,
  type JSHandle,
  type Locator,
  type Page,
  test,
} from "@playwright/test";
import {
  getMapInstance,
  getOnMapSeriesCards,
  type MapInstance,
} from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import { PUBLIC_MAP_MAX_ZOOM } from "@/lib/map/config";

let server: http.Server | undefined;

test.beforeEach(async ({ page }) => {
  server = await openExport(page, exportRoot(), { pagePath: "/" });
});

test.afterEach(() => {
  server?.close();
  server = undefined;
});

/** 地図の上の、`name` のボタンを返す。 */
function getControl(page: Page, name: string): Locator {
  return page
    .locator("[data-map-controls]")
    .getByRole("button", { name, exact: true });
}

/** 画面がスマホの幅かを返す。 */
function isMobileWidth(page: Page): boolean {
  return getViewport(page).width < 768;
}

/** 地図のズームが `zoom` になるまで待つ。 */
async function expectZoom(
  map: JSHandle<MapInstance>,
  zoom: number,
): Promise<void> {
  await expect
    .poll(() => map.evaluate((instance) => instance.getZoom()))
    .toBeCloseTo(zoom, 3);
}

/** `a` と `b` の矩形が重ならないことを、`a` の動きが落ち着くまで待って確かめる。 */
async function expectApart(a: Locator, b: Locator): Promise<void> {
  await expect
    .poll(async () => {
      const [first, second] = [await a.boundingBox(), await b.boundingBox()];

      if (first === null || second === null) {
        return false;
      }

      return (
        first.x + first.width <= second.x ||
        second.x + second.width <= first.x ||
        first.y + first.height <= second.y ||
        second.y + second.height <= first.y
      );
    })
    .toBe(true);
}

/** `upper` の下端が `lower` の上端より上にあることを、`upper` の動きが落ち着くまで待って確かめる。 */
async function expectAbove(upper: Locator, lower: Locator): Promise<void> {
  await expect(async () => {
    const [first, second] = [
      await upper.boundingBox(),
      await lower.boundingBox(),
    ];

    if (first === null || second === null) {
      throw new Error("矩形を取れない");
    }

    expect(first.y + first.height).toBeLessThanOrEqual(second.y);
  }).toPass({ timeout: 5_000 });
}

test("拡大を押すと 1 段拡大し、縮小を押すと 1 段縮小する", async ({ page }) => {
  const map = await getMapInstance(page);

  await map.evaluate((instance) => instance.jumpTo({ zoom: 4 }));

  await getControl(page, "拡大").click();
  await expectZoom(map, 5);

  await getControl(page, "縮小").click();
  await expectZoom(map, 4);
});

test("地図を回して傾けると北を上に戻すボタンが出て、押すと方位と傾きが 0 に戻ってボタンが消える", async ({
  page,
}) => {
  const map = await getMapInstance(page);
  const north = getControl(page, "北を上に戻す");

  await expect(getControl(page, "拡大")).toBeVisible();
  await expect(north).toBeHidden();

  await map.evaluate((instance) => instance.jumpTo({ bearing: 60, pitch: 30 }));
  await expect(north).toBeVisible();

  await north.click();
  await expect
    .poll(() =>
      map.evaluate((instance) => [
        Math.abs(instance.getBearing()),
        instance.getPitch(),
      ]),
    )
    .toEqual([0, 0]);
  await expect(north).toBeHidden();
});

test("拡大の上限では拡大を、縮小の下限では縮小を押せない", async ({ page }) => {
  const map = await getMapInstance(page);
  const zoomIn = getControl(page, "拡大");
  const zoomOut = getControl(page, "縮小");

  await map.evaluate(
    (instance, zoom) => instance.jumpTo({ zoom }),
    PUBLIC_MAP_MAX_ZOOM - 0.5,
  );
  await zoomIn.click();
  await expectZoom(map, PUBLIC_MAP_MAX_ZOOM);
  await expect(zoomIn).toBeDisabled();
  await expect(zoomOut).toBeEnabled();

  // 下限は画面の高さで変わるので、値を決めず、下限より小さいズームを渡して MapLibre に下限で止めさせる。
  await map.evaluate((instance) => instance.jumpTo({ zoom: -2 }));
  await expect(zoomOut).toBeDisabled();
  await expect(zoomIn).toBeEnabled();
});

test("動きを減らす設定では、押した時点で拡大が終わっている", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  const map = await getMapInstance(page);

  await map.evaluate((instance) => instance.jumpTo({ zoom: 4 }));

  const zoom = await map.evaluate((instance) => {
    document
      .querySelector<HTMLElement>('[data-map-controls] [aria-label="拡大"]')
      ?.click();

    return instance.getZoom();
  });

  expect(zoom).toBeCloseTo(5, 3);
});

test("横断テーマのモードの間はボタンを出さず、モードから出ると出す", async ({
  page,
}) => {
  const controls = page.locator("[data-map-controls]");
  const modeSwitch = page.locator("[data-mode-switch]");

  await expect(controls).toHaveCount(1);
  await modeSwitch.getByRole("button", { name: /横断テーマ/ }).click();
  await expect(controls).toHaveCount(0);

  await modeSwitch.getByRole("button", { name: /^地図/ }).click();
  await expect(controls).toHaveCount(1);
});

test("スマホの幅では、シートの上端のすぐ上の右端に出て、全面の段では出ない", async ({
  page,
}) => {
  test.skip(!isMobileWidth(page), "シートはスマホの幅だけに置く");

  const controls = page.locator("[data-map-controls]");
  const sheet = page.getByTestId("bottom-sheet");

  // 出典表記が右端の近くまで届く、狭い端末の幅にする。
  await page.setViewportSize({ width: 320, height: 568 });
  await expectApart(controls, sheet);
  await expectApart(controls, page.locator(".maplibregl-ctrl-attrib"));
  await expectApart(controls, page.getByRole("banner"));

  await sheet.getByTestId("bottom-sheet-handle").click();
  await expect(sheet).toHaveAttribute("data-stage", "full");
  await expect(controls).toHaveCount(0);
});

for (const width of [768, 1440, 1600]) {
  test(`幅 ${width}px のデスクトップの幅で、ボタンは出典表記・era スライダー・詳細カードのどれとも重ならず、一覧パネルと詳細カードは era スライダーより上で止まる`, async ({
    page,
  }) => {
    test.skip(isMobileWidth(page), "詳細カードはデスクトップの幅だけに置く");

    await page.setViewportSize({ width, height: 900 });
    await getOnMapSeriesCards(page).first().click();

    const controls = page.locator("[data-map-controls]");
    const card = page
      .getByRole("complementary")
      .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) });

    await expect(card).toBeVisible();
    await expectApart(card, controls);
    await expectApart(controls, page.locator(".maplibregl-ctrl-attrib"));
    await expectApart(controls, page.getByRole("slider").first());

    const panel = page.getByRole("complementary").filter({
      has: page.getByRole("heading", { name: "コテンラジオのシリーズ" }),
    });
    const eraSlider = page.getByTestId("era-slider");

    await expectAbove(panel, eraSlider);
    await expectAbove(card, eraSlider);
  });
}
