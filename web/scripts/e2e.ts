/**
 * 画面の操作と配置を見る E2E（`tests/e2e/` の Playwright の spec）が、ブラウザで開いた配信物から観測を集める関数と、地図の点の画面座標を求める関数と、一覧のカードと、描かれた MapLibre の地図を返す関数と、配信物の元になったシリーズの一覧を読む関数を置く。
 * 配信物を開く機構（配信・外部への通信の遮断・ページの遷移）は持たず、`scripts/smoke.ts` の `openExport` が持つ。
 *
 * 判定を回すのは `tests/e2e/` の spec で、このモジュールは判定しない。
 */

import fs from "node:fs";
import path from "node:path";
import type { JSHandle, Locator, Page } from "@playwright/test";
import { openExport, type Viewport } from "@scripts/smoke";
import { getPresentEnd } from "@/lib/era/scale";
import { parseSeries, type SeriesList } from "@/lib/schema/series";

/** 配信物のディレクトリ（`root`）の元になった `catalog/series.json` を読み、スキーマを通したシリーズの一覧を返す。 */
export function loadCatalogSeries(root: string): SeriesList {
  const file = path.join(root, "../../catalog/series.json");

  return parseSeries(
    JSON.parse(fs.readFileSync(file, "utf8")),
    getPresentEnd(new Date()),
  );
}

/** 画面上の矩形（CSS ピクセル）。 */
export type Rect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

/**
 * 初期表示の一覧パネルと、地図に出ているシリーズの区画に並ぶシリーズの名前。
 *
 * 名前の並びは、地図に点が描かれているシリーズと一致する。
 */
export type PanelObservation = {
  /**
   * 一覧パネルの枠線を含む外形の矩形。
   * パネルが無ければ null。
   */
  panelRect: Rect | null;
  onMapSeriesTitles: string[];
};

/**
 * ページを開いて、初期表示の一覧パネルの矩形と、地図に出ているシリーズの名前を集める。
 * 判定はしない。
 */
export async function observePanel(
  page: Page,
  root: string,
): Promise<PanelObservation> {
  const server = await openExport(page, root, { pagePath: "/" });

  try {
    return await page.evaluate(() => {
      const rect = document
        .querySelector("[data-series-panel]")
        ?.getBoundingClientRect();

      return {
        panelRect: rect
          ? {
              left: rect.left,
              top: rect.top,
              right: rect.right,
              bottom: rect.bottom,
            }
          : null,
        onMapSeriesTitles: Array.from(
          document.querySelectorAll(
            '[data-section="on-map"] [data-series-title]',
          ),
        ).map((title) => title.textContent ?? ""),
      };
    });
  } finally {
    server.close();
  }
}

/** 選択が無い間の一覧（`list`）にある「地図に出ているシリーズ」の区画の、シリーズのカードのボタンを、並んでいる順に指す locator を返す。 */
export function getOnMapSeriesCards(list: Page | Locator): Locator {
  return list
    .getByRole("region", { name: /^地図に出ているシリーズ/ })
    .getByRole("listitem")
    .getByRole("button");
}

/** 画面のどこかで、終わりのある CSS の動きが進んでいれば true を返す。 */
export function hasRunningMotion(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    document
      .getAnimations()
      .some(
        (animation) =>
          animation.playState === "running" &&
          animation.effect?.getComputedTiming().endTime !== Infinity,
      ),
  );
}

/**
 * 終わりのある CSS の動きがすべて止まるまで待ち、5 秒たっても止まらなければ throw する。
 * シートは目標の高さを越えた所で一度止まってから戻るので、Playwright の `click` が待つだけでは、押す途中で要素がずれて click が届かないことがある。
 */
export async function waitForMotionEnd(page: Page): Promise<void> {
  const deadline = Date.now() + 5_000;

  while (await hasRunningMotion(page)) {
    if (Date.now() > deadline) {
      throw new Error("CSS の動きが 5 秒たっても止まらない");
    }

    await page.waitForTimeout(50);
  }
}

/** 経度・緯度（度）の点を、`view` の視野で描いた画面上の座標（CSS ピクセル、左上が原点）。 */
export type ScreenPoint = { x: number; y: number };

/**
 * `view` の中心と `padding` を持つ `size` の地図に、`point` が描かれる画面上の座標を返す。
 * Web メルカトルで、MapLibre の既定の 512px のタイルを使う。
 *
 * 中心は `padding` を除いた領域の中央に描かれる。
 */
export function toScreenPoint(
  point: { longitude: number; latitude: number },
  view: {
    longitude: number;
    latitude: number;
    zoom: number;
    paddingLeft: number;
  },
  size: Viewport,
): ScreenPoint {
  const worldSize = 512 * 2 ** view.zoom;
  const mercator = (longitude: number, latitude: number) => {
    const radians = (latitude * Math.PI) / 180;

    return {
      x: ((longitude + 180) / 360) * worldSize,
      y:
        ((1 - Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) /
          2) *
        worldSize,
    };
  };
  const center = mercator(view.longitude, view.latitude);
  const target = mercator(point.longitude, point.latitude);

  return {
    x: (view.paddingLeft + size.width) / 2 + target.x - center.x,
    y: size.height / 2 + target.y - center.y,
  };
}

/**
 * 円の色とみなす画素の、`dotColor` からの RGB の差の和の上限。
 *
 * 円は era スライダーのカレントウィンドウとの重なりで薄く描かれて地の色と混ざるので、ちょうど同じ色の画素だけを探すと見つからないことがある。
 */
const DOT_COLOR_TOLERANCE = 60;

/**
 * 円を返す順。
 * `closest` は `dotColor` に色が近い順、`topmost` は画面の上から下、同じ高さでは左から右の順。
 */
export type CircleOrder = "closest" | "topmost";

/**
 * 地図の動きと読み込みが止まるまで待ち、アプリが地図の canvas に描き終えた絵を PNG の data URL で返す。
 *
 * ブラウザが canvas を画面に出す前の絵なので、地図が画面に見えることの検査には使えず、次の不具合があっても正しい絵を返す。
 *
 * - CSS で地図が隠れている
 * - アプリが地図の描き直しを忘れ、画面が古いままになっている
 */
async function captureIdleMap(page: Page): Promise<string> {
  const map = await getMapInstance(page);

  return map.evaluate(
    (instance) =>
      new Promise<string>((resolve) => {
        // canvas の絵は描いたフレームの処理が終わると消えるので、同じフレームの中で地図が呼ぶ `idle` のリスナーで読み取る。
        instance.once("idle", () => resolve(instance.getCanvas().toDataURL()));

        // 止まっている地図は `idle` を呼ばないので、1 フレーム描き直させる。
        instance.triggerRepaint();
      }),
  );
}

/**
 * 地図の円が描かれていて、地図の canvas が最前面にある画面上の位置を、止まった地図の絵の画素から探して返す。
 * `dotColor` は円の色（`#rrggbb`）で、`searchTop`（CSS ピクセル）より上は探さない。
 * 円が描かれていないか、どの円も一覧パネルや詳細カードの下にあれば null を返す。
 *
 * 位置はカメラ位置や `padding` から計算せず、画素から求める。
 */
export async function findCirclePoint(
  page: Page,
  options: { dotColor: string; searchTop: number; order: CircleOrder },
): Promise<ScreenPoint | null> {
  // 負荷の高い WebKit は、地図が最後に描いたフレームを画面に出さず、古い絵を残すことがある。
  // `page.screenshot` で画面を撮ると、古い絵の円の位置を返し、押しても実際の円に当たらないので、canvas の絵を読む。
  const imageUrl = await captureIdleMap(page);

  return page.evaluate(
    async ({ imageUrl, dotColor, tolerance, searchTop, order }) => {
      const response = await fetch(imageUrl);
      const bitmap = await createImageBitmap(await response.blob());
      const context = new OffscreenCanvas(
        bitmap.width,
        bitmap.height,
      ).getContext("2d");

      if (context === null) {
        throw new Error("地図の絵を読む 2d の context を作れなかった");
      }

      context.drawImage(bitmap, 0, 0);

      const { data, width } = context.getImageData(
        0,
        0,
        bitmap.width,
        bitmap.height,
      );
      // canvas は端末の画素比で描かれるので、CSS ピクセルへ戻す比を持つ。
      const scale = width / window.innerWidth;
      const dotRgb = [1, 3, 5].map((start) =>
        Number.parseInt(dotColor.slice(start, start + 2), 16),
      );

      // 円の色に近い画素だけを候補にする。
      // 地名の文字のような濃い画素を押さないよう、背景から遠い画素は候補にしない。
      const candidates: { pixel: number; distance: number }[] = [];

      for (let pixel = 0; pixel < data.length / 4; pixel += 1) {
        const distance = dotRgb.reduce(
          (sum, channel, index) =>
            sum + Math.abs(channel - data[pixel * 4 + index]),
          0,
        );

        if (
          distance < tolerance &&
          Math.floor(pixel / width) / scale >= searchTop
        ) {
          candidates.push({ pixel, distance });
        }
      }

      // `closest` は色の近い画素から順に、`topmost` は走査順（上から下、同じ高さでは左から右）のまま試す。
      if (order === "closest") {
        candidates.sort((a, b) => a.distance - b.distance);
      }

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
      imageUrl,
      tolerance: DOT_COLOR_TOLERANCE,
      ...options,
    },
  );
}

/** ブラウザの中の MapLibre の地図のうち、E2E が呼ぶメソッドだけの型。 */
export type MapInstance = {
  getCanvas: () => HTMLCanvasElement;
  once: (type: "idle", listener: () => void) => void;
  triggerRepaint: () => void;
  getStyle: () => { layers: { id: string }[] };
  removeLayer: (id: string) => void;
  getCenter: () => { lng: number; lat: number };
  getZoom: () => number;
  getBearing: () => number;
  getPitch: () => number;
  jumpTo: (camera: { zoom?: number; bearing?: number; pitch?: number }) => void;
  /** 地図に描かれた、`layers` のレイヤの事物と、その feature-state（`state`）を返す。 */
  queryRenderedFeatures: (options: { layers: string[] }) => {
    source: string;
    id?: string | number;
    state: Record<string, unknown>;
  }[];
  /** 地図の左上からの位置（px）にある地点の、経度と緯度を返す。 */
  unproject: (point: [number, number]) => { lng: number; lat: number };
};

/**
 * ページに描かれた MapLibre の地図を、ブラウザの中の値への参照で返す。
 * 地図が描かれていないか、React の要素から地図へ辿れなければ throw する。
 *
 * 画面は地図を `window` に出さないので、react-map-gl が子へ地図を渡す context の値を、地図の DOM に付いた React の内部の木から探す。
 */
export async function getMapInstance(
  page: Page,
): Promise<JSHandle<MapInstance>> {
  const container = page.locator("[mapboxgl-children]");

  await container.waitFor({ state: "attached" });

  return container.evaluateHandle((element) => {
    type Fiber = {
      return: Fiber | null;
      memoizedProps: {
        value?: { map?: { getMap?: () => MapInstance } };
      } | null;
    };

    const fiberKey = Object.keys(element).find((key) =>
      key.startsWith("__reactFiber$"),
    );
    const elementFiber =
      fiberKey === undefined
        ? null
        : (element as unknown as Record<string, Fiber>)[fiberKey];

    for (let fiber = elementFiber; fiber !== null; fiber = fiber.return) {
      const map = fiber.memoizedProps?.value?.map?.getMap?.();

      if (map !== undefined) {
        return map;
      }
    }

    throw new Error("地図の DOM から MapLibre の地図へ辿れなかった");
  });
}
