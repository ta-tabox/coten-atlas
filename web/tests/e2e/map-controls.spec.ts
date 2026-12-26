/**
 * 地図の上の拡大・縮小のボタン（デスクトップの幅）と、北を上に戻すコンパス（スマホの幅）が、地図を動かすことと、ほかの部品と重ならない位置に出ることを見る。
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
  waitForMotionEnd,
} from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import { PANEL_RIGHT_EDGE_PX } from "@/components/screen/panel-layout";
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

/** `locator` の矩形を返し、画面に無ければ throw する。 */
async function getRect(
  locator: Locator,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const rect = await locator.boundingBox();

  if (rect === null) {
    throw new Error(`${locator} が画面に無い`);
  }

  return rect;
}

/** `a` と `b` の矩形が重ならないことを、動きが落ち着くまで待って確かめる。 */
async function expectApart(a: Locator, b: Locator): Promise<void> {
  await expect(async () => {
    const [first, second] = [await getRect(a), await getRect(b)];
    const gap = Math.max(
      second.x - (first.x + first.width),
      first.x - (second.x + second.width),
      second.y - (first.y + first.height),
      first.y - (second.y + second.height),
    );

    expect(gap).toBeGreaterThanOrEqual(0);
  }).toPass({ timeout: 5_000 });
}

/** `upper` の下端が `lower` の上端より上にあることを、動きが落ち着くまで待って確かめる。 */
async function expectAbove(upper: Locator, lower: Locator): Promise<void> {
  await expect(async () => {
    const [first, second] = [await getRect(upper), await getRect(lower)];

    expect(first.y + first.height).toBeLessThanOrEqual(second.y);
  }).toPass({ timeout: 5_000 });
}

/** 地図の左上から `point`（px）の位置にある地点の、経度と緯度を返す。 */
function getLocationAt(
  map: JSHandle<MapInstance>,
  point: [number, number],
): Promise<{ lng: number; lat: number }> {
  return map.evaluate((instance, position) => {
    const { lng, lat } = instance.unproject(position);

    return { lng, lat };
  }, point);
}

/** 地図の方位が 0 になるまで待つ。 */
async function expectNorthUp(map: JSHandle<MapInstance>): Promise<void> {
  await expect
    .poll(() => map.evaluate((instance) => Math.abs(instance.getBearing())))
    .toBe(0);
}

for (const { state, isPanelOpen } of [
  { state: "開いている", isPanelOpen: true },
  { state: "閉じた", isPanelOpen: false },
]) {
  test(`デスクトップの幅で一覧パネルを${state}とき、拡大と縮小を押すと、パネルに隠れない領域の中央の地点を動かさずに 1 段ずつ変わる`, async ({
    page,
  }) => {
    test.skip(isMobileWidth(page), "拡大と縮小はデスクトップの幅だけに置く");

    const map = await getMapInstance(page);
    const { width, height } = getViewport(page);
    const left = isPanelOpen ? PANEL_RIGHT_EDGE_PX : 0;
    const focus: [number, number] = [(left + width) / 2, height / 2];

    if (!isPanelOpen) {
      await page.getByRole("button", { name: "一覧を閉じる" }).click();
    }

    await map.evaluate((instance) => instance.jumpTo({ zoom: 4 }));

    const location = await getLocationAt(map, focus);

    for (const [name, zoom] of [
      ["拡大", 5],
      ["縮小", 4],
    ] as const) {
      await getControl(page, name).click();
      await expectZoom(map, zoom);

      const moved = await getLocationAt(map, focus);

      expect(moved.lng).toBeCloseTo(location.lng, 3);
      expect(moved.lat).toBeCloseTo(location.lat, 3);
    }
  });
}

test("拡大の上限では拡大を、縮小の下限では縮小を押せない", async ({ page }) => {
  test.skip(isMobileWidth(page), "拡大と縮小はデスクトップの幅だけに置く");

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
  test.skip(isMobileWidth(page), "拡大と縮小はデスクトップの幅だけに置く");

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

test("デスクトップの幅では、コンパスを出さず、右ボタンのドラッグでも Shift と矢印のキーでも地図が回らず傾かない", async ({
  page,
}) => {
  test.skip(isMobileWidth(page), "スマホの幅では地図を回せる");

  const map = await getMapInstance(page);

  await expect(getControl(page, "拡大")).toBeVisible();
  await expect(getControl(page, "北を上に戻す")).toHaveCount(0);

  await page.mouse.move(900, 300);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(1100, 450, { steps: 10 });
  await page.mouse.up({ button: "right" });

  await page.locator(".maplibregl-canvas").focus();
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowUp");
  // キーで回す動きは 300ms かけて進む。
  await page.waitForTimeout(500);

  expect(
    await map.evaluate((instance) => [
      Math.abs(instance.getBearing()),
      instance.getPitch(),
    ]),
  ).toEqual([0, 0]);
});

test("スマホの幅では、北が上のときからコンパスだけを出し、地図を回すと針も回り、押すと北が上に戻る", async ({
  page,
}) => {
  test.skip(!isMobileWidth(page), "コンパスはスマホの幅だけに置く");

  const map = await getMapInstance(page);
  const compass = getControl(page, "北を上に戻す");
  const needle = compass.locator("svg").first();

  await expect(compass).toBeVisible();
  await expect(getControl(page, "拡大")).toHaveCount(0);
  await expect(getControl(page, "縮小")).toHaveCount(0);

  await map.evaluate((instance) => instance.jumpTo({ bearing: 60 }));
  await expect(needle).toHaveAttribute("style", /rotate\(-60deg\)/);

  await compass.click();
  await expectNorthUp(map);
  await expect(needle).toHaveAttribute("style", /rotate\(-?0deg\)/);
});

test("スマホの幅では、2 本の指をひねると地図が回り、傾きは付かない", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "e2e-android",
    "2 本の指の操作は、Chromium の CDP でだけ送れる",
  );

  const map = await getMapInstance(page);
  const cdp = await page.context().newCDPSession(page);
  const center = { x: 200, y: 260 };

  /** 中心を挟んで向かい合う 2 本の指を、`degrees` だけひねった位置で返す。 */
  function getFingers(degrees: number): { x: number; y: number }[] {
    const angle = (degrees * Math.PI) / 180;
    const [dx, dy] = [80 * Math.cos(angle), 80 * Math.sin(angle)];

    return [
      { x: center.x - dx, y: center.y - dy },
      { x: center.x + dx, y: center.y + dy },
    ];
  }

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: getFingers(0),
  });

  for (let degrees = 5; degrees <= 60; degrees += 5) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: getFingers(degrees),
    });
    await page.waitForTimeout(20);
  }

  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });

  await expect
    .poll(() => map.evaluate((instance) => Math.abs(instance.getBearing())))
    .toBeGreaterThan(20);
  expect(await map.evaluate((instance) => instance.getPitch())).toBe(0);
});

test("スマホの幅で地図を回した後にデスクトップの幅へ広げると、北が上に戻る", async ({
  page,
}) => {
  test.skip(!isMobileWidth(page), "地図を回せるのはスマホの幅だけ");

  const map = await getMapInstance(page);

  await map.evaluate((instance) => instance.jumpTo({ bearing: 60 }));
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(getControl(page, "拡大")).toBeVisible();
  await expectNorthUp(map);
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

test("スマホの幅では、コンパスはヘッダーの下に出て、シートの段を変えても動かず、expanded の段では出ない", async ({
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

  // コンパスが現れる動きの途中の位置と比べない。
  await waitForMotionEnd(page);

  const position = await controls.boundingBox();

  await sheet.locator('[data-tag-filter-toggle="compact"]').click();
  await expect(sheet).toHaveAttribute("data-stage", "half");
  await waitForMotionEnd(page);
  expect(await controls.boundingBox()).toEqual(position);
  await expectApart(controls, sheet);

  await sheet.getByTestId("bottom-sheet-handle").click();
  await expect(sheet).toHaveAttribute("data-stage", "expanded");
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
