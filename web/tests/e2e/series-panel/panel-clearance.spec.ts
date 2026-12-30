/**
 * 初期表示で、ヨーロッパから東の点が一覧パネルの下に隠れていないかを見る。
 * 地図の視野をヘッダー・一覧パネル・詳細カードの寸法だけずらす実装（`MapCanvas` の `padding`）が、それらの実際の位置と合っているかも、ここで見る。
 *
 * 地図の点の画面座標は MapLibre から取れないので、初期の視野の式（`toScreenPoint`）で求める。
 * 点が描かれるシリーズは、一覧パネルの「地図に出ているシリーズ」の区画に並ぶシリーズに等しい。
 */

import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  getOnMapSeriesCards,
  loadCatalogSeries,
  observePanel,
  toScreenPoint,
} from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { DESKTOP_INITIAL_VIEW_STATE } from "@/lib/map/config";

const CATALOG = path.join(exportRoot(), "../../catalog");

/** 南北アメリカのどの点よりも東で、ヨーロッパのどの点よりも西にある経度（度）。 */
const AMERICAS_EAST_EDGE_LONGITUDE = -30;

type LocusFeature = {
  geometry: { coordinates: [number, number] };
  properties: { seriesId: string };
};

test("初期表示で、ヨーロッパから東の点は、どれも一覧パネルの外にある", async ({
  page,
}) => {
  const series = loadCatalogSeries(exportRoot());
  const loci: { features: LocusFeature[] } = JSON.parse(
    fs.readFileSync(path.join(CATALOG, "loci.geojson"), "utf8"),
  );
  const observation = await observePanel(page, exportRoot());
  const size = getViewport(page);

  test.skip(
    size.width < 768,
    "一覧パネルを開いたまま視野をずらすのはデスクトップの幅だけ",
  );

  expect(observation.panelRect).not.toBeNull();
  expect(observation.onMapSeriesTitles.length).toBeGreaterThan(0);

  const panel = observation.panelRect;
  const seriesIds = new Set(
    series
      .filter((row) => observation.onMapSeriesTitles.includes(row.title))
      .map((row) => row.id),
  );
  const points = loci.features
    .filter((feature) => seriesIds.has(feature.properties.seriesId))
    .map((feature) => feature.geometry.coordinates)
    // アメリカの点が一覧パネルに隠れるのは、`DESKTOP_INITIAL_VIEW_STATE` が許す。
    .filter(([longitude]) => longitude > AMERICAS_EAST_EDGE_LONGITUDE);

  expect(points.length).toBeGreaterThan(0);
  expect(panel?.right).toBeCloseTo(PANEL_RIGHT_EDGE_PX, 0);

  for (const [longitude, latitude] of points) {
    const { x, y } = toScreenPoint(
      { longitude, latitude },
      { ...DESKTOP_INITIAL_VIEW_STATE, paddingLeft: PANEL_RIGHT_EDGE_PX },
      size,
    );
    const isInsidePanel =
      panel !== null &&
      x >= panel.left &&
      x <= panel.right &&
      y >= panel.top &&
      y <= panel.bottom;

    expect(isInsidePanel, `(${longitude}, ${latitude}) → (${x}, ${y})`).toBe(
      false,
    );
  }
});

test("詳細カードの左端は、地図の視野の右の余白の幅だけ画面の右端から離れている", async ({
  page,
}) => {
  const { width } = getViewport(page);

  test.skip(
    width < 768,
    "詳細カードの幅だけ視野をずらすのはデスクトップの幅だけ",
  );

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    await getOnMapSeriesCards(page).first().click();

    const card = page
      .getByRole("complementary")
      .filter({ has: page.getByRole("button", { name: "詳細を閉じる" }) });

    // 詳細カードは右上の角から広がって現れるので、広がり終えて左端が止まるまで測り直す。
    await expect
      .poll(async () => (await card.boundingBox())?.x)
      .toBeCloseTo(width - DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX, 0);
  } finally {
    server.close();
  }
});

test("ヘッダーの下端は、地図の視野の上の余白の高さだけ画面の上端から離れている", async ({
  page,
}) => {
  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const header = await page.getByRole("banner").boundingBox();

    expect(header).not.toBeNull();
    expect((header?.y ?? 0) + (header?.height ?? 0)).toBeCloseTo(
      HEADER_HEIGHT_PX,
      0,
    );
  } finally {
    server.close();
  }
});
