/**
 * スマホの幅で、一覧のシートと詳細のシートを入れ替える画面の配置と操作を見る。
 * 見るのは、段ごとの要素の出入り・ドラッグとタップで移る段・2 枚の入れ替えと、シート・era スライダー・出典表記の矩形の位置関係である。
 *
 * 相手は `next build` が吐いた `out/` の実物なので、`pnpm build` の後でしか回せない。
 * デスクトップの幅ではシートを置かないので、`e2e-desktop` では飛ばす。
 */

import { expect, type Locator, type Page, test } from "@playwright/test";
import { getOnMapSeriesCards, hasRunningMotion } from "@scripts/e2e";
import { exportRoot, getViewport, openExport } from "@scripts/smoke";
import { halfHeightPx } from "@/lib/sheet/sheet-height";

/** シートの上端が、段の高さから外れてよい幅（px）。 */
const TOP_TOLERANCE_PX = 16;

/** `half` の段のシートの上端の位置（px）を、画面の高さ（px）から求めて返す。 */
function getHalfSheetTop(heightPx: number): number {
  return heightPx - halfHeightPx({ heightPx, rootFontSizePx: 16 });
}

/** 最も高く広げた `expanded` の段のシートの上端の位置（px）。 */
const EXPANDED_SHEET_TOP_PX = 5.5 * 16;

/**
 * `locator` の矩形を、動きが止まるまで待ってから返す。
 * シートは段が変わると高さが動くので、動いている途中の矩形では位置を比べられない。
 * シートは目標の高さを越えた所で 100ms ほど止まってから戻るので、矩形が変わらないことに加えて、終わりのある動きが残っていないことも待つ。
 * 要素が画面に無いか、動きが止まらなければ throw する。
 */
async function getRect(locator: Locator) {
  let previous = await locator.boundingBox();

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await locator.page().waitForTimeout(100);

    const current = await locator.boundingBox();

    if (current === null || previous === null) {
      throw new Error("矩形を取れない");
    }

    if (
      current.x === previous.x &&
      current.y === previous.y &&
      current.width === previous.width &&
      current.height === previous.height &&
      !(await hasRunningMotion(locator.page()))
    ) {
      return current;
    }

    previous = current;
  }

  throw new Error("矩形が 3 秒たっても止まらない");
}

/**
 * スマホの幅の画面を開き、`run` へシートの要素を渡して、終わったら配信を止める。
 * スマホの幅でなければ、テストを飛ばす。
 */
async function withSheetPage(
  page: Page,
  run: (parts: {
    size: { width: number; height: number };
    sheet: Locator;
    detailSheet: Locator;
    listItem: Locator;
  }) => Promise<void>,
): Promise<void> {
  const size = getViewport(page);

  test.skip(size.width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), { pagePath: "/" });

  try {
    const sheet = page.getByTestId("bottom-sheet");
    const listItem = getOnMapSeriesCards(sheet).first();

    await run({
      size,
      sheet,
      detailSheet: page.getByTestId("detail-sheet"),
      listItem,
    });
  } finally {
    server.close();
  }
}

/**
 * 取っ手の行の中央を押して離す。
 * `peek` と `half` の段では `expanded` の段へ広げ、`expanded` の段では `half` の段へ戻す。
 */
async function tapHandle(page: Page) {
  await listHandle(page).click();
}

/** 一覧のシートの取っ手の行を返す。 */
function listHandle(page: Page): Locator {
  return page.getByTestId("bottom-sheet").getByTestId("bottom-sheet-handle");
}

/** スワイプを始めてから離すまでにかかったことにする時間（ms）。 */
const SWIPE_DURATION_MS = 40;

/** ページの `performance.now` を、呼んだ時刻に `offsetMs` を足した値で止め、`null` なら元へ戻す。 */
async function holdClock(page: Page, offsetMs: number | null): Promise<void> {
  await page.evaluate((offset) => {
    // 差し替えた関数は `performance` 自身のプロパティになるので、消すと元の関数へ戻る。
    if (offset === null) {
      Reflect.deleteProperty(performance, "now");
      return;
    }

    const held = performance.now() + offset;

    performance.now = () => held;
  }, offsetMs);
}

/**
 * `locator` の中央から縦に `distance`（px、正で下）だけマウスで速く動かして離す。
 * 速く動かすので、シートは動かした向きの隣の段へ移る。
 *
 * シートは離したときの速さを `performance.now` で測るので、動かす間はその時計を止め、`SWIPE_DURATION_MS` で動かしたことにする。
 * 止めないと、CPU が詰まって離すのが 100ms 遅れただけで、速く動かしたと見なされない。
 */
async function swipeFrom(page: Page, locator: Locator, distance: number) {
  const rect = await getRect(locator);
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;

  await holdClock(page, 0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + Math.sign(distance) * DRAG_START_PX);
  await page.mouse.move(x, y + distance);
  await holdClock(page, SWIPE_DURATION_MS);
  await page.mouse.up();
  await holdClock(page, null);
}

/** 取っ手の行の中央から縦に `distance`（px、正で下）だけ速く動かして離す。 */
async function swipeHandle(page: Page, distance: number) {
  await swipeFrom(page, listHandle(page), distance);
}

test("初期表示で、シートに era スライダーとタグのボタンが出て、タグの列と一覧の項目は出ていない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, listItem }) => {
    await expect(listHandle(page)).toBeVisible();
    await expect(sheet).toHaveAttribute("data-stage", "peek");
    await expect(page.getByTestId("era-slider")).toBeVisible();
    await expect(tagButton(page)).toBeInViewport();
    await expect(tagRowToggle(page)).not.toBeInViewport();
    await expect(tagList(page)).toBeHidden();
    await expect(listItem).not.toBeInViewport();
  });
});

test("peek の段で、era スライダーはシートの中にある", async ({ page }) => {
  await withSheetPage(page, async ({ sheet }) => {
    const sheetRect = await getRect(sheet);
    const slider = await getRect(page.getByTestId("era-slider"));

    expect(slider.y).toBeGreaterThanOrEqual(sheetRect.y);
    expect(slider.y + slider.height).toBeLessThanOrEqual(
      sheetRect.y + sheetRect.height,
    );
  });
});

/**
 * `peek` と `collapsed` の段の間を移すときに、取っ手を縦に動かす距離（px）。
 * 2 つの段の高さの差の半分より長くし、遅い環境で動かす速さが下限に届かなくても、離した高さに最も近い段が移る先の段になるようにする。
 */
const CLOSED_SWIPE_PX = 120;

/** 一覧のシートの、一覧を切り替えるトグルを返す。 */
function modeToggle(page: Page): Locator {
  return page.getByTestId("bottom-sheet").locator("[data-mode-switch]");
}

/** 一覧のシートの、`peek` の段に出す漏斗のボタンを返す。 */
function tagButton(page: Page): Locator {
  return page
    .getByTestId("bottom-sheet")
    .locator('[data-tag-filter-toggle="compact"]');
}

/** 一覧のシートの、`half` と `expanded` の段に出す「タグで絞り込む」のボタンを返す。 */
function tagRowToggle(page: Page): Locator {
  return page
    .getByTestId("bottom-sheet")
    .locator('[data-tag-filter-toggle="text"]');
}

/** 一覧のシートの、タグの絞り込みの列を返す。 */
function tagList(page: Page): Locator {
  return page
    .getByTestId("bottom-sheet")
    .getByRole("list", { name: "タグで絞り込む" });
}

test("peek の段で漏斗のボタンを押すと、シートが half の段へ広がり、漏斗のボタンが消えて、トグル・era スライダー・「タグで絞り込む」・タグの列・一覧が上から並び、折り返したタグがどれも画面の中に収まる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ size, sheet, listItem }) => {
    await tagButton(page).click();
    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect(tagButton(page)).toHaveCount(0);

    const handle = await getRect(listHandle(page));
    const toggle = await getRect(modeToggle(page));
    const slider = await getRect(page.getByTestId("era-slider"));
    const rowToggle = await getRect(tagRowToggle(page));
    const tags = await getRect(tagList(page));
    const item = await getRect(listItem);

    expect(toggle.y).toBeGreaterThanOrEqual(handle.y + handle.height);
    expect(slider.y).toBeGreaterThanOrEqual(toggle.y + toggle.height);
    expect(rowToggle.y).toBeGreaterThanOrEqual(slider.y + slider.height);
    expect(tags.y).toBeGreaterThanOrEqual(rowToggle.y + rowToggle.height);
    expect(tags.y + tags.height).toBeLessThanOrEqual(size.height);
    expect(item.y).toBeGreaterThanOrEqual(tags.y + tags.height);

    // 横へはみ出して隠れるタグが無いことを、列の中身の幅が枠の幅を超えないことで見る。
    expect(
      await tagList(page).evaluate(
        (list) => list.scrollWidth <= list.clientWidth,
      ),
    ).toBe(true);
  });
});

for (const { reducedMotion, isAnimated } of [
  { reducedMotion: "no-preference", isAnimated: true },
  { reducedMotion: "reduce", isAnimated: false },
] as const) {
  test(`peek の段で漏斗のボタンを押したとき、シートの高さとタグの列が${isAnimated ? "同時に動き始める" : "動かずに切り替わる"}（prefers-reduced-motion: ${reducedMotion}）`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await withSheetPage(page, async ({ sheet }) => {
      // 押した直後に、シートと列のそれぞれに、動いている途中の値があるかを読む。
      // 次の描画まで待つと、描画が動きの長さより遅れた端末で、読む前に動きが終わる。
      const moving = await sheet.evaluate(async (element) => {
        const drawer = element.querySelector("[data-tag-filter-drawer]");

        element
          .querySelector<HTMLButtonElement>(
            '[data-tag-filter-toggle="compact"]',
          )
          ?.click();
        // React は押下の変更をマイクロタスクで画面に反映する。
        await Promise.resolve();

        return {
          stage: element.getAttribute("data-stage"),
          sheet: element.getAnimations().length > 0,
          drawer: (drawer?.getAnimations().length ?? 0) > 0,
        };
      });

      expect(moving).toEqual({
        stage: "half",
        sheet: isAnimated,
        drawer: isAnimated,
      });
    });
  });
}

test("era スライダーを閉じたまま peek の段から漏斗のボタンを押すと、シートの高さ・era スライダー・タグの列が、同じ時間と同じイージングで動く", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    await swipeHandle(page, -70);
    await page.getByRole("button", { name: "時代スライダーを閉じる" }).click();
    await swipeHandle(page, CLOSED_SWIPE_PX);
    await expect(sheet).toHaveAttribute("data-stage", "peek");
    await getRect(sheet);

    const timings = await sheet.evaluate(async (element) => {
      element
        .querySelector<HTMLButtonElement>('[data-tag-filter-toggle="compact"]')
        ?.click();
      // 次の描画まで待つと、描画が動きの長さより遅れた端末で、読む前に動きが終わる。
      // React は押下の変更をマイクロタスクで画面に反映する。
      await Promise.resolve();

      return [
        { target: element, property: "height" },
        {
          target: element.querySelector("[data-sheet-era]"),
          property: "grid-template-rows",
        },
        {
          target: element.querySelector("[data-tag-filter-drawer]"),
          property: "grid-template-rows",
        },
      ].map(({ target, property }) => {
        const timing = target
          ?.getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === property,
          )
          ?.effect?.getTiming();

        return { duration: timing?.duration, easing: timing?.easing };
      });
    });

    expect(timings[0]?.duration).toBeGreaterThan(0);
    expect(timings[1]).toEqual(timings[0]);
    expect(timings[2]).toEqual(timings[0]);
  });
});

test("地図の件数が 1 桁・2 桁・3 桁のどれでも、トグルの幅は変わらない", async ({
  page,
}) => {
  await withSheetPage(page, async () => {
    const toggle = modeToggle(page);
    const count = toggle
      .getByRole("button", { name: /^地図/ })
      .getByText(/^\d+$/);
    const widths: number[] = [];

    // 件数はカタログの中身で変わるので、描いた数字を書き換えて桁数を揃える。
    for (const text of ["8", "88", "888"]) {
      await count.evaluate((element, value) => {
        element.textContent = value;
      }, text);
      widths.push((await getRect(toggle)).width);
    }

    expect(widths).toEqual([widths[0], widths[0], widths[0]]);
  });
});

test("collapsed の段では、トグル・era スライダー・タグのボタンが画面に出ず、シートは取っ手の高さだけになる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    await swipeHandle(page, CLOSED_SWIPE_PX);
    await expect(sheet).toHaveAttribute("data-stage", "collapsed");

    await expect(modeToggle(page)).not.toBeInViewport();
    await expect(page.getByTestId("era-slider")).not.toBeInViewport();
    await expect(tagButton(page)).not.toBeInViewport();

    const sheetRect = await getRect(sheet);
    const handle = await getRect(listHandle(page));

    expect(sheetRect.y + sheetRect.height).toBeCloseTo(
      handle.y + handle.height,
      0,
    );
  });
});

test("peek の段から取っ手を上へ動かすと、離す前から一覧の項目が見える", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, listItem }) => {
    const handle = await getRect(listHandle(page));
    const x = handle.x + handle.width / 2;
    const y = handle.y + handle.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - DRAG_START_PX);
    await page.mouse.move(x, y - 150);

    await expect(sheet).toHaveAttribute("data-stage", "peek");
    await expect(listItem).toBeVisible();
    await expect(listItem).toBeInViewport();

    await page.mouse.up();
  });
});

test("peek から half の段へ移すと、閉じるボタンの幅が途中の値を通って広がる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const closeButton = page.getByTestId("era-slider-close");

    // フレームごとに幅を測ると、CPU が詰まって動きの間に 1 フレームも描けないときに途中の値を取り逃す。
    // 幅が動き始めた時点で動きを止め、半分の時間まで進めた幅を測ってから、続きを動かす。
    const widths = await closeButton.evaluateHandle((element) => {
      const recorded: number[] = [element.getBoundingClientRect().width];

      const observer = new MutationObserver(() => {
        const transition = element
          .getAnimations()
          .find(
            (animation) =>
              animation instanceof CSSTransition &&
              animation.transitionProperty === "width",
          );

        if (transition === undefined) {
          return;
        }

        observer.disconnect();
        transition.pause();
        transition.currentTime =
          Number(transition.effect?.getComputedTiming().duration) / 2;
        recorded.push(element.getBoundingClientRect().width);
        transition.play();
      });

      observer.observe(element, { attributes: true });

      return recorded;
    });

    await swipeHandle(page, -70);
    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect
      .poll(async () => (await closeButton.boundingBox())?.width)
      .toBe(44);

    const [closedWidth, midwayWidth] = await widths.jsonValue();

    expect(closedWidth).toBe(0);
    expect(midwayWidth).toBeGreaterThan(0);
    expect(midwayWidth).toBeLessThan(44);
  });
});

test("絞り込んだままシートを collapsed の段へ下げると、出典表記のすぐ上に解除のボタンが出て、押すと絞り込みが外れて消える", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const clearButton = page.locator('[data-tag-filter-clear="backdrop"]');

    await tagButton(page).click();
    await tagList(page).getByRole("button").first().click();
    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect(clearButton).toBeHidden();

    // スワイプで移る段は動かす速さで変わるので、取っ手のキーボードの操作で `half` から `expanded`、`collapsed` の段へ移す。
    const handleButton = listHandle(page).getByRole("button");

    await handleButton.press("Enter");
    await expect(sheet).toHaveAttribute("data-stage", "expanded");
    await handleButton.press("Enter");
    await expect(sheet).toHaveAttribute("data-stage", "collapsed");

    await expect(clearButton).toBeInViewport();

    const button = await getRect(clearButton);
    const attribution = await getRect(page.locator(".maplibregl-ctrl-attrib"));
    const gap = attribution.y - (button.y + button.height);

    expect(gap, "出典表記との間").toBeGreaterThanOrEqual(0);
    expect(gap, "出典表記との間").toBeLessThan(24);

    await clearButton.click();

    await expect(clearButton).toBeHidden();
    await expect(tagList(page).locator('[aria-pressed="true"]')).toHaveCount(0);
    await expect(sheet).toHaveAttribute("data-stage", "collapsed");
  });
});

test("peek の段で漏斗のボタンを押すとシートが half の段へ広がってタグの列が開き、タグを押すと絞り込む", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, listItem }) => {
    await tagButton(page).click();
    await expect(tagList(page)).toBeInViewport();
    await expect(sheet).toHaveAttribute("data-stage", "half");

    await tagList(page).getByRole("button").first().click();

    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect(listItem).toBeVisible();
    await expect(
      tagList(page).getByRole("button", { pressed: true }),
    ).toHaveCount(1);
  });
});

test("取っ手を上へ動かすと一覧の項目が出て、シートの上端が half の段の高さの付近に来る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ size, sheet, listItem }) => {
    await swipeHandle(page, -70);
    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect(listItem).toBeVisible();

    const listSheet = await getRect(sheet);

    expect(
      Math.abs(listSheet.y - getHalfSheetTop(size.height)),
      `シートの上端 ${listSheet.y}`,
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);
  });
});

/** スワイプの最初に動かす距離（px）で、シートがドラッグと決める距離（`POINTER_AXIS_SLOP_PX`）を超える。 */
const DRAG_START_PX = 8;

/** 段の高さの動きが目標を越えて戻る分として、止まった位置より上へ上がってよい高さ（px）。 */
const OVERSHOOT_TOLERANCE_PX = 40;

/** 出典表記の下端とシートの上端の差として許す幅（px）。 */
const ATTRIBUTION_GAP_TOLERANCE_PX = 2;

/**
 * 出典表記が、`sheet` の上端のすぐ上の左端にあり、ヘッダーの下端より下にあることを確かめる。
 * `label` は失敗したときの文に添える。
 */
async function expectAttributionOnSheet(
  page: Page,
  sheet: Locator,
  label: string,
): Promise<void> {
  const attribution = await getRect(page.locator(".maplibregl-ctrl-attrib"));
  const header = await getRect(page.locator("[data-site-header]"));
  const sheetRect = await getRect(sheet);

  expect(
    Math.abs(attribution.y + attribution.height - sheetRect.y),
    `${label} の出典表記の下端とシートの上端の差`,
  ).toBeLessThanOrEqual(ATTRIBUTION_GAP_TOLERANCE_PX);
  expect(attribution.x, `${label} の出典表記の左端`).toBeLessThanOrEqual(
    ATTRIBUTION_GAP_TOLERANCE_PX,
  );
  expect(attribution.y, `${label} の出典表記の上端`).toBeGreaterThanOrEqual(
    header.y + header.height,
  );
}

test("どの段でも、出典表記はシートの上端のすぐ上の左端にあり、expanded の段でもヘッダーに隠れない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    // 取っ手のタップは peek から expanded へ、expanded から half へ移す。
    for (const stage of ["peek", "expanded", "half"]) {
      await expect(sheet).toHaveAttribute("data-stage", stage);
      await expectAttributionOnSheet(page, sheet, stage);
      await tapHandle(page);
    }
  });
});

test("詳細のシートを出している間は、出典表記は詳細のシートの上端のすぐ上にある", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await tapHandle(page);
    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    await expectAttributionOnSheet(page, detailSheet, "詳細の half");
  });
});

test("ドラッグの途中も、出典表記はシートの上端に付いて動く", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const handle = await getRect(listHandle(page));
    const x = handle.x + handle.width / 2;
    const y = handle.y + handle.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 120, { steps: 6 });

    const attribution = await getRect(page.locator(".maplibregl-ctrl-attrib"));
    const sheetRect = await getRect(sheet);

    expect(
      Math.abs(attribution.y + attribution.height - sheetRect.y),
      "ドラッグの途中の出典表記の下端とシートの上端の差",
    ).toBeLessThanOrEqual(ATTRIBUTION_GAP_TOLERANCE_PX);
    expect(sheetRect.y, "ドラッグの途中のシートの上端").toBeLessThan(
      handle.y - 60,
    );

    await page.mouse.up();
  });
});

test("half の段で era スライダーを閉じても、トグルの位置は変わらない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    await swipeHandle(page, -70);
    await expect(sheet).toHaveAttribute("data-stage", "half");

    const before = await getRect(modeToggle(page));

    await sheet.getByRole("button", { name: /閉じる/ }).click();
    await expect(
      sheet.getByRole("button", { name: /時代を変える/ }),
    ).toBeVisible();

    const after = await getRect(modeToggle(page));

    expect(after.x).toBe(before.x);
    // 出し直すボタンはトグルより背が高く、行の中央に揃えるので、その差の半分まではずれてよい。
    expect(Math.abs(after.y - before.y)).toBeLessThanOrEqual(3);
  });
});

test("幅 375px の端末でも、era スライダーを閉じると、「時代を変える」ボタンはトグルと同じ行の右端に出る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const width = 375;

    await page.setViewportSize({ width, height: 667 });
    await swipeHandle(page, -70);
    await sheet.getByRole("button", { name: /閉じる/ }).click();

    const toggle = await getRect(modeToggle(page));
    const restoreButton = await getRect(
      sheet.getByRole("button", { name: /時代を変える/ }),
    );

    expect(restoreButton.y).toBeLessThan(toggle.y + toggle.height);
    // 見出しの行の右の余白 16px と、シートの枠線の分だけ内側にある。
    expect(restoreButton.x + restoreButton.width).toBeGreaterThan(width - 20);
  });
});

test("幅 320px の端末では、「時代を変える」ボタンを次の行へ送らず、年の範囲の末尾を省略してトグルの右に収める", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const width = 320;

    await page.setViewportSize({ width, height: 568 });
    await swipeHandle(page, -70);
    await sheet.getByRole("button", { name: /閉じる/ }).click();

    const button = sheet.getByRole("button", { name: /時代を変える/ });
    const label = button.locator("span");

    await expect(button).toBeVisible();
    // 年の範囲の長さは最初の窓で変わるので、一番長い形へ差し替えて測る。
    await label.evaluate((element) => {
      element.textContent = "前2180年〜前1328年";
    });

    const toggle = await getRect(modeToggle(page));
    const restoreButton = await getRect(button);

    expect(restoreButton.y).toBeLessThan(toggle.y + toggle.height);
    expect(restoreButton.x).toBeGreaterThanOrEqual(toggle.x + toggle.width);
    expect(restoreButton.x + restoreButton.width).toBeLessThanOrEqual(width);
    expect(
      await label.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true);
  });
});

test("half の段で、閉じるボタンが era スライダーを隠し、「時代を変える」ボタンが戻す", async ({
  page,
}) => {
  await withSheetPage(page, async () => {
    await swipeHandle(page, -70);
    await expect(page.getByTestId("era-slider")).toBeVisible();

    await page.getByRole("button", { name: "時代スライダーを閉じる" }).click();
    await expect(page.getByTestId("era-slider")).toBeHidden();

    await page.getByRole("button", { name: "時代を変える" }).click();
    await expect(page.getByTestId("era-slider")).toBeVisible();
  });
});

test("expanded の段でも era スライダーを出して閉じられ、広げ直すと隠れた状態から始まる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const slider = page.getByTestId("era-slider");
    const restoreButton = page.getByRole("button", { name: "時代を変える" });

    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");
    await expect(slider).toBeHidden();

    await restoreButton.click();
    await expect(slider).toBeVisible();
    await expect(sheet).toHaveAttribute("data-stage", "expanded");

    await page.getByRole("button", { name: "時代スライダーを閉じる" }).click();
    await expect(slider).toBeHidden();

    await restoreButton.click();
    await expect(slider).toBeVisible();

    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "half");
    await expect(slider).toBeVisible();

    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");
    await expect(slider).toBeHidden();
    await expect(restoreButton).toBeVisible();
  });
});

test("peek の段で取っ手を押すと expanded の段になり、シートの上端がヘッダーと出典表記の下に来て、era スライダーは隠れる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");

    const expandedSheet = await getRect(sheet);

    expect(
      Math.abs(expandedSheet.y - EXPANDED_SHEET_TOP_PX),
      `シートの上端 ${expandedSheet.y}`,
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);
    await expect(page.getByTestId("era-slider")).toBeHidden();
  });
});

test("取っ手を短く下へスワイプすると隣の段へ移り、上へスワイプすると戻る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    await swipeHandle(page, CLOSED_SWIPE_PX);
    await expect(sheet).toHaveAttribute("data-stage", "collapsed");
    await expect(page.getByTestId("era-slider")).not.toBeInViewport();

    await swipeHandle(page, -CLOSED_SWIPE_PX);
    await expect(sheet).toHaveAttribute("data-stage", "peek");
    await expect(page.getByTestId("era-slider")).toBeInViewport();
  });
});

test("一覧から 1 件選ぶと、一覧のシートが隠れ、詳細のシートが half の段で開く", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, detailSheet, listItem }) => {
    await swipeHandle(page, -70);
    await listItem.click();

    await expect(detailSheet).toHaveAttribute("data-stage", "half");
    await expect(
      detailSheet.getByRole("button", { name: "選択を解除" }),
    ).toBeVisible();
    await expect(sheet).toBeHidden();

    const detailRect = await getRect(detailSheet);
    const size = getViewport(page);

    expect(
      Math.abs(detailRect.y - getHalfSheetTop(size.height)),
      `詳細のシートの上端 ${detailRect.y}`,
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);
  });
});

test("一覧から 1 件選んだ間は、一覧のシートのタグのボタンを操作できない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await swipeHandle(page, -70);
    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    const isInert = await tagRowToggle(page).evaluate(
      (button) => button.closest("[inert]") !== null,
    );

    expect(isInert).toBe(true);
  });
});

test("expanded の段で一覧から選んで詳細を閉じると、一覧のシートが expanded の段で戻る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, detailSheet, listItem }) => {
    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");
    await listItem.click();

    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    await detailSheet.getByRole("button", { name: "選択を解除" }).click();

    await expect(sheet).toBeVisible();
    await expect(sheet).toHaveAttribute("data-stage", "expanded");
    await expect(detailSheet).toBeHidden();
  });
});

test("詳細を閉じた後は、詳細のシートの文字が一覧のシートの上に描かれない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, detailSheet, listItem }) => {
    await swipeHandle(page, -70);
    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    await detailSheet.getByRole("button", { name: "選択を解除" }).click();
    await expect(sheet).toBeVisible();
    await expect(detailSheet).toBeHidden();

    // Playwright の可視の判定は、透明度と、祖先の `visibility: hidden` を子が上書きした場合を見ないので、描かれる文字を数える。
    const paintedTexts = await detailSheet.evaluate(
      (root) =>
        [...root.querySelectorAll("h2, h3, p, a, button")].filter((element) => {
          let opacity = 1;

          for (
            let node: Element | null = element;
            node !== null;
            node = node.parentElement
          ) {
            opacity *= Number(getComputedStyle(node).opacity);
          }

          const rect = element.getBoundingClientRect();

          return (
            getComputedStyle(element).visibility === "visible" &&
            opacity > 0 &&
            rect.height > 0 &&
            rect.bottom > root.getBoundingClientRect().top
          );
        }).length,
    );

    expect(paintedTexts).toBe(0);
  });
});

test("expanded の段の一覧から選ぶと、詳細のシートは一覧のシートの上端から動き始める", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, detailSheet, listItem }) => {
    await tapHandle(page);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");

    const listRect = await getRect(sheet);

    // 詳細のシートを出すと決めた描画の上端を、枠の属性が変わった直後に測る。
    const startTop = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const frame = document.querySelectorAll("[data-sheet-swap]")[1];

          new MutationObserver((_, observer) => {
            const aside = frame.querySelector("[data-bottom-sheet]");

            if (frame.getAttribute("data-sheet-swap") === "in" && aside) {
              observer.disconnect();
              resolve(aside.getBoundingClientRect().top);
            }
          }).observe(frame, { attributes: true });
        }),
    );

    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    expect(
      Math.abs((await startTop) - listRect.y),
      `一覧のシートの上端 ${listRect.y}`,
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);
  });
});

test("expanded の段で閉じた詳細のシートをもう一度開くと、詳細のシートも出典表記も、止まる位置より上へ大きく越えない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, detailSheet, listItem }) => {
    await swipeHandle(page, -70);
    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    await detailSheet.getByTestId("bottom-sheet-handle").click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");
    await getRect(detailSheet);

    await detailSheet.getByRole("button", { name: "選択を解除" }).click();
    await expect(sheet).toBeVisible();
    await getRect(sheet);

    // 一覧のシートは詳細のシートが下がりきるより早く出し終えるので、下がっていく詳細のシートを測らないよう、見えなくなるまで待つ。
    await expect(detailSheet).toBeHidden();

    // 開き直してから動き終わるまでの間、詳細のシートの上端と出典表記の下端が最も高く上がった位置を、フレームごとに測る。
    const highest = page.evaluate(
      () =>
        new Promise<{ sheetTop: number; attributionBottom: number }>(
          (resolve) => {
            const attribution = document.querySelector(
              ".maplibregl-ctrl-attrib",
            );
            const started = performance.now();
            let sheetTop = Number.POSITIVE_INFINITY;
            let attributionBottom = Number.POSITIVE_INFINITY;

            function sample() {
              const detail = document.querySelector(
                '[data-testid="detail-sheet"]',
              );

              if (detail !== null && attribution !== null) {
                sheetTop = Math.min(
                  sheetTop,
                  detail.getBoundingClientRect().top,
                );
                attributionBottom = Math.min(
                  attributionBottom,
                  attribution.getBoundingClientRect().bottom,
                );
              }

              if (performance.now() - started < 1000) {
                requestAnimationFrame(sample);
              } else {
                resolve({ sheetTop, attributionBottom });
              }
            }

            requestAnimationFrame(sample);
          },
        ),
    );

    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    const settledTop = (await getRect(detailSheet)).y;
    const { sheetTop, attributionBottom } = await highest;

    expect(
      settledTop - sheetTop,
      `詳細のシートが最も高く上がった位置 ${sheetTop}、止まった位置 ${settledTop}`,
    ).toBeLessThanOrEqual(OVERSHOOT_TOLERANCE_PX);
    expect(
      settledTop - attributionBottom,
      `出典表記の下端が最も高く上がった位置 ${attributionBottom}、詳細のシートが止まった位置 ${settledTop}`,
    ).toBeLessThanOrEqual(OVERSHOOT_TOLERANCE_PX);
  });
});

test("詳細のシートを中身の上から下げきっても、peek の段で止まり、詳細を閉じない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await swipeHandle(page, -70);
    await listItem.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");

    await swipeFrom(page, detailSheet.getByRole("heading", { level: 2 }), 400);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");

    await swipeFrom(page, detailSheet.getByRole("heading", { level: 2 }), 200);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");
    await expect(detailSheet.getByRole("heading", { level: 2 })).toBeVisible();
  });
});

test("シートの高さは段が変わると動く", async ({ page }) => {
  await withSheetPage(page, async ({ sheet }) => {
    const transition = await sheet.evaluate((element) => {
      const style = getComputedStyle(element);

      return {
        property: style.transitionProperty,
        duration: style.transitionDuration,
      };
    });

    expect(transition.property).toContain("height");
    expect(transition.duration).toBe("0.45s");
  });
});

test("出典表記は、ボタンに隠さず全文を一行で出し、背景を持たない", async ({
  page,
}) => {
  await withSheetPage(page, async ({ size }) => {
    const attribution = page.locator(".maplibregl-ctrl-attrib");

    await expect(attribution).toContainText("OpenFreeMap");
    await expect(
      attribution.locator(".maplibregl-ctrl-attrib-button"),
    ).toBeHidden();

    const rect = await getRect(attribution);
    const background = await attribution.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );

    // 一行なら高さは文字 1 行分に収まり、2 行に折り返すとその倍になる。
    expect(rect.height, "出典表記の高さ").toBeLessThan(24);
    expect(rect.x + rect.width, "出典表記の右端").toBeLessThanOrEqual(
      size.width,
    );
    expect(background).toBe("rgba(0, 0, 0, 0)");
  });
});

test("詳細の見出しの × を押すと、選択が外れて一覧の項目が戻る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await tapHandle(page);
    await listItem.click();
    await detailSheet.getByRole("button", { name: "選択を解除" }).click();

    await expect(listItem).toBeVisible();
  });
});

test("シートの中身の上から上へ動かすと expanded の段へ、expanded の段で下へ動かすと half の段へ移る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet, listItem }) => {
    await swipeHandle(page, -70);
    await expect(sheet).toHaveAttribute("data-stage", "half");

    await swipeFrom(page, listItem, -70);
    await expect(sheet).toHaveAttribute("data-stage", "expanded");

    await swipeFrom(page, listItem, 70);
    await expect(sheet).toHaveAttribute("data-stage", "half");
  });
});

test("peek の段で、押せる要素でない中身を押すと expanded の段へ広がる", async ({
  page,
}) => {
  await withSheetPage(page, async ({ sheet }) => {
    const sheetRect = await getRect(sheet);
    const handle = await getRect(listHandle(page));

    // 取っ手の行のすぐ下の左端は、モードのタブの行の左の余白で、押せる要素が無い。
    await page.mouse.click(sheetRect.x + 4, handle.y + handle.height + 4);

    await expect(sheet).toHaveAttribute("data-stage", "expanded");
  });
});

/** 一覧の先頭のシリーズを選び、詳細のシートが `half` の段で止まるまで待つ。 */
async function openDetail(
  page: Page,
  detailSheet: Locator,
  listItem: Locator,
): Promise<void> {
  await swipeHandle(page, -70);
  await listItem.click();
  await expect(detailSheet).toHaveAttribute("data-stage", "half");
  await getRect(detailSheet);
}

/** エピソードの一覧が、`expanded` の段のシートに収まらないシリーズの id。 */
const LONG_SERIES_ID = "mughal-teikoku";

/** 年代の注釈を持つシリーズの id。 */
const NOTED_SERIES_ID = "roshi-soshi";

/** エピソードと近い主題が `expanded` の段のシートに収まり、同じ時代は収まらないシリーズの id。 */
const SHORT_SERIES_ID = "yoshida-shoin";

/**
 * スマホの幅の画面を、シリーズ `seriesId` を選んだ状態で開き、`run` へ `half` の段の詳細のシートを渡して、終わったら配信を止める。
 * スマホの幅でなければ、テストを飛ばす。
 */
async function withSeriesDetail(
  page: Page,
  seriesId: string,
  run: (detailSheet: Locator) => Promise<void>,
): Promise<void> {
  test.skip(getViewport(page).width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), {
    pagePath: `/?series=${seriesId}`,
  });

  try {
    const detailSheet = page.getByTestId("detail-sheet");

    await expect(detailSheet.locator("ol > li").first()).toBeVisible();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");
    await getRect(detailSheet);
    await run(detailSheet);
  } finally {
    server.close();
  }
}

/** `locator` の矩形が `sheet` の見える範囲の中に縦に収まっているかを返す。 */
async function isInsideSheet(
  locator: Locator,
  sheet: Locator,
): Promise<boolean> {
  const rect = await getRect(locator);
  const sheetRect = await getRect(sheet);

  return (
    rect.y >= sheetRect.y &&
    rect.y + rect.height <= sheetRect.y + sheetRect.height
  );
}

test("詳細のシートの half の段に、エピソードの 1 件目の全体と 2 件目の頭が見える", async ({
  page,
}) => {
  await withSheetPage(page, async ({ size, detailSheet, listItem }) => {
    await openDetail(page, detailSheet, listItem);

    const rows = detailSheet.locator("ol > li");

    expect(await isInsideSheet(rows.nth(0), detailSheet)).toBe(true);
    expect((await getRect(rows.nth(1))).y).toBeLessThan(size.height);
  });
});

test("half の段でエピソードのタブを押すと expanded の段へ広がり、題とタブの行だけが上に残り、最後のエピソードまで辿り着ける", async ({
  page,
}) => {
  await withSeriesDetail(page, LONG_SERIES_ID, async (detailSheet) => {
    await detailSheet
      .getByRole("button", { name: "エピソード", exact: true })
      .click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

    const title = await getRect(detailSheet.getByRole("heading", { level: 2 }));
    const tabs = detailSheet.locator("[data-detail-tabs]");
    const labels = await getRect(
      detailSheet.getByRole("list", { name: "タグ", exact: true }),
    );
    const tabsTop = (await getRect(tabs)).y;

    expect(tabsTop - (title.y + title.height)).toBeLessThanOrEqual(
      TOP_TOLERANCE_PX,
    );
    expect(labels.y + labels.height, "タグの下端").toBeLessThanOrEqual(tabsTop);

    const lastRow = detailSheet.locator("ol > li").last();

    await lastRow.scrollIntoViewIfNeeded();
    expect(await isInsideSheet(lastRow, detailSheet)).toBe(true);
    expect(
      Math.abs((await getRect(tabs)).y - tabsTop),
      "読み進めた後のタブの行のずれ",
    ).toBeLessThanOrEqual(1);
  });
});

/** スクロールが止まった後に、位置を直す動きが起きるなら終わっている時間（ms）。 */
const SETTLE_WAIT_MS = 1000;

test("expanded の段でタグの途中までスクロールしても、タグが題の下で切れた位置では止まらず、エピソードの途中と末尾では止まる", async ({
  page,
}) => {
  // 区画の途中で止まれるのは、一覧が `expanded` の段の枠より長いシリーズだけである。
  await withSeriesDetail(page, LONG_SERIES_ID, async (detailSheet) => {
    await detailSheet.getByTestId("bottom-sheet-handle").click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");
    await getRect(detailSheet);

    const scroll = detailSheet.locator("[data-sheet-scroll]");
    const tabs = detailSheet.locator("[data-detail-tabs]");
    const scrollTo = (top: number) =>
      scroll.evaluate((element, value) => {
        element.scrollTop = value;
      }, top);
    const tabsOffset = async () =>
      (await getRect(tabs)).y - (await getRect(scroll)).y;
    const headerHeight = await tabsOffset();

    await scrollTo(headerHeight * 0.8);
    await expect
      .poll(async () => Math.abs(await tabsOffset()))
      .toBeLessThanOrEqual(1);

    await scrollTo(headerHeight * 0.2);
    await expect.poll(tabsOffset).toBeCloseTo(headerHeight, 0);

    const maxTop = await scroll.evaluate(
      (element) => element.scrollHeight - element.clientHeight,
    );

    for (const top of [headerHeight + 30, maxTop]) {
      await scrollTo(top);
      await page.waitForTimeout(SETTLE_WAIT_MS);
      expect(
        Math.abs((await scroll.evaluate((el) => el.scrollTop)) - top),
        `${top}px で止めたスクロールの位置のずれ`,
      ).toBeLessThanOrEqual(1);
    }
  });
});

test("年代とタグを隠した詳細のシートを取っ手で half の段へ戻すと、年代とタグから見え、peek の段の高さも変わらない", async ({
  page,
}) => {
  await withSeriesDetail(page, LONG_SERIES_ID, async (detailSheet) => {
    const heading = detailSheet.getByRole("heading", { level: 2 });
    const getScrollTop = () =>
      detailSheet
        .locator("[data-sheet-scroll]")
        .evaluate((element) => element.scrollTop);

    await swipeFrom(page, heading, 300);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");

    const peekHeight = (await getRect(detailSheet)).height;
    const handle = detailSheet.getByTestId("bottom-sheet-handle");

    await detailTab(detailSheet, "エピソード").click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");
    await getRect(detailSheet);
    await expect.poll(getScrollTop).toBeGreaterThan(0);
    await handle.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "half");
    expect(
      await isInsideSheet(
        detailSheet.getByRole("list", { name: "タグ", exact: true }),
        detailSheet,
      ),
    ).toBe(true);
    await expect.poll(getScrollTop).toBe(0);

    await swipeFrom(page, heading, 300);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");
    expect((await getRect(detailSheet)).height).toBeCloseTo(peekHeight, 0);
  });
});

test("peek の段の高さは、注釈の有無でも地名の長さでも変わらない", async ({
  page,
}) => {
  const heights: number[] = [];

  for (const seriesId of ["seppuku", "osman-teikoku", "chinggis-khan"]) {
    await withSeriesDetail(page, seriesId, async (detailSheet) => {
      await swipeFrom(
        page,
        detailSheet.getByRole("heading", { level: 2 }),
        300,
      );
      await expect(detailSheet).toHaveAttribute("data-stage", "peek");
      heights.push((await getRect(detailSheet)).height);
    });
  }

  for (const height of heights) {
    expect(height).toBeCloseTo(heights[0], 0);
  }
});

test("peek の段で「諸説あり」を押すと、シートの高さを変えずに注釈が画面の中へ重なって開く", async ({
  page,
}) => {
  await withSeriesDetail(page, NOTED_SERIES_ID, async (detailSheet) => {
    const note = detailSheet.locator("[data-time-range-note]");

    await swipeFrom(page, detailSheet.getByRole("heading", { level: 2 }), 300);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");

    const closedHeight = (await getRect(detailSheet)).height;

    await detailSheet.getByRole("button", { name: "諸説あり" }).click();
    await expect(note).toBeVisible();
    await expect(note).toBeInViewport({ ratio: 1 });
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");
    expect((await getRect(detailSheet)).height).toBeCloseTo(closedHeight, 0);
  });
});

test("peek の段で開いた注釈の上を押すか縦に動かしても、注釈が閉じるだけで、後ろのシートは動かない", async ({
  page,
}) => {
  await withSeriesDetail(page, NOTED_SERIES_ID, async (detailSheet) => {
    const note = detailSheet.locator("[data-time-range-note]");

    await swipeFrom(page, detailSheet.getByRole("heading", { level: 2 }), 300);
    await expect(detailSheet).toHaveAttribute("data-stage", "peek");

    const { height } = await getRect(detailSheet);

    for (const distance of [0, -30]) {
      await detailSheet.getByRole("button", { name: "諸説あり" }).click();
      await expect(note).toBeVisible();

      const rect = await getRect(note);
      const x = rect.x + rect.width / 3;
      const y = rect.y + rect.height / 2;

      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + distance);
      await page.mouse.up();

      await expect(note).toBeHidden();
      await expect(detailSheet).toHaveAttribute("data-stage", "peek");
      expect((await getRect(detailSheet)).height).toBeCloseTo(height, 0);
    }
  });
});

test("注釈を開いたままブラウザの「進む」でシートが閉じると、注釈も消え、戻って開き直しても閉じている", async ({
  page,
}) => {
  await withSeriesDetail(page, NOTED_SERIES_ID, async (detailSheet) => {
    const note = detailSheet.locator("[data-time-range-note]");

    await detailSheet.getByRole("button", { name: "選択を解除" }).click();
    await expect(detailSheet).toBeHidden();
    await page.goBack();
    await expect(detailSheet).toBeVisible();
    await getRect(detailSheet);

    await detailSheet.getByRole("button", { name: "諸説あり" }).click();
    await expect(note).toBeVisible();

    await page.goForward();
    await expect(detailSheet).toBeHidden();
    await expect(note).toBeHidden();

    await page.goBack();
    await expect(detailSheet).toBeVisible();
    await expect(note).toBeHidden();
  });
});

test("half の段でエピソードの行を押すと、expanded の段へ広がって題とタブの行だけが上に残り、その行の角に配信基盤のリンクが出る", async ({
  page,
}) => {
  await withSeriesDetail(page, LONG_SERIES_ID, async (detailSheet) => {
    const row = detailSheet.locator("ol > li").first().getByRole("button");

    await row.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

    const popover = detailSheet.locator("[data-listen-popover]:popover-open");

    await expect(popover.getByRole("link", { name: /Spotify/ })).toBeVisible();

    const rowRect = await getRect(row);
    const popoverRect = await getRect(popover);

    expect(
      Math.abs(popoverRect.y - (rowRect.y + rowRect.height)),
      "リンクを出す中身の上端と行の下端の差",
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);

    const scrollRect = await getRect(
      detailSheet.locator("[data-sheet-scroll]"),
    );
    const tabRect = await getRect(
      detailSheet.getByRole("button", { name: "エピソード", exact: true }),
    );
    const labelsRect = await getRect(
      detailSheet.getByRole("list", { name: "タグ", exact: true }),
    );

    expect(
      tabRect.y - scrollRect.y,
      "スクロールの枠の上端とタブの差",
    ).toBeLessThanOrEqual(TOP_TOLERANCE_PX);
    expect(labelsRect.y + labelsRect.height, "タグの下端").toBeLessThanOrEqual(
      scrollRect.y + 1,
    );
  });
});

test("expanded の段で年代とタグが見えているときにエピソードの行を押すと、スクロールせずに配信基盤のリンクが出る", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await openDetail(page, detailSheet, listItem);
    await detailSheet.getByTestId("bottom-sheet-handle").click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");
    await getRect(detailSheet);

    await detailSheet.locator("ol > li").first().getByRole("button").click();
    await expect(
      detailSheet.locator("[data-listen-popover]:popover-open"),
    ).toHaveCount(1);
    expect(
      await detailSheet
        .locator("[data-sheet-scroll]")
        .evaluate((element) => element.scrollTop),
    ).toBe(0);
  });
});

test("expanded の段でエピソードの行を続けて押すと、配信基盤のリンクが押すたびに開閉する", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await openDetail(page, detailSheet, listItem);

    const row = detailSheet.locator("ol > li").first().getByRole("button");
    const popover = detailSheet.locator("[data-listen-popover]:popover-open");

    await row.click();
    await expect(popover).toHaveCount(1);
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

    await row.click();
    await expect(popover).toHaveCount(0);

    await row.click();
    await expect(popover).toHaveCount(1);

    await row.click();
    await expect(popover).toHaveCount(0);
  });
});

for (const { from, swipeTarget } of [
  { from: "押した行", swipeTarget: "ol > li:first-child button" },
  {
    from: "開いた中身",
    swipeTarget: "[data-listen-popover]:popover-open",
  },
]) {
  test(`expanded の段で配信基盤のリンクを出したまま${from}の上から下へ動かすと、リンクが消えて half の段へ移る`, async ({
    page,
  }) => {
    await withSheetPage(page, async ({ detailSheet, listItem }) => {
      await openDetail(page, detailSheet, listItem);

      const halfHeight = (await getRect(detailSheet)).height;

      await detailSheet.getByTestId("bottom-sheet-handle").click();
      await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

      const expandedHeight = (await getRect(detailSheet)).height;
      const popover = detailSheet.locator("[data-listen-popover]:popover-open");

      await detailSheet.locator("ol > li").first().getByRole("button").click();
      await expect(popover).toHaveCount(1);

      // 速さによらず half の段へ移るよう、half の段の高さの少し上で離す。
      await swipeFrom(
        page,
        detailSheet.locator(swipeTarget),
        (expandedHeight - halfHeight) * 0.8,
      );
      await expect(detailSheet).toHaveAttribute("data-stage", "half");
      await expect(popover).toHaveCount(0);
    });
  });
}

test("配信基盤のリンクを出したまま取っ手をキーボードで押して half の段へ戻すと、リンクが消える", async ({
  page,
}) => {
  await withSheetPage(page, async ({ detailSheet, listItem }) => {
    await openDetail(page, detailSheet, listItem);
    await detailSheet.locator("ol > li").first().getByRole("button").click();

    const popover = detailSheet.locator("[data-listen-popover]:popover-open");

    await expect(popover).toHaveCount(1);
    await detailSheet
      .getByTestId("bottom-sheet-handle")
      .getByRole("button")
      .press("Enter");
    await expect(detailSheet).not.toHaveAttribute("data-stage", "expanded");
    await expect(popover).toHaveCount(0);
  });
});

test("同じ時代のタブを押すと、タブが一行に収まったまま年表が出て、行を押すとそのシリーズの詳細へ移る", async ({
  page,
}) => {
  test.skip(getViewport(page).width >= 768, "シートはスマホの幅だけに置く");

  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=oda-nobunaga",
  });

  try {
    const detailSheet = page.getByTestId("detail-sheet");
    const tabs = detailSheet.locator("[data-detail-tabs]");
    const contemporaryTab = tabs.getByRole("button", { name: /同じ時代/ });

    await contemporaryTab.click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

    const tabsRect = await getRect(tabs);
    const lastTab = await getRect(contemporaryTab);

    expect(lastTab.x + lastTab.width, "タブの右端").toBeLessThanOrEqual(
      tabsRect.x + tabsRect.width,
    );

    const slider = detailSheet.getByTestId("zoomed-era-slider");

    // 選択中のシリーズの横棒は期間の全体を占めるので、全期間が重なる行の横棒と両端が揃い、どちらも目盛りの両端と揃う。
    const yearsRect = await getRect(slider.getByTestId("zoomed-era-years"));
    const selectedBar = await getRect(slider.locator("[data-selected-bar]"));
    const fullOverlapBar = await getRect(
      slider
        .getByRole("button", { name: /エリザベス1世/ })
        .locator("[data-timeline-bar]"),
    );

    for (const bar of [selectedBar, fullOverlapBar]) {
      expect(bar.x, "横棒の左端").toBeCloseTo(yearsRect.x, 0);
      expect(bar.width, "横棒の幅").toBeCloseTo(yearsRect.width, 0);
    }

    const row = detailSheet
      .getByRole("list", { name: "同じ時代のシリーズ", exact: true })
      .getByRole("button")
      .last();
    const title = await row.locator("[data-timeline-title]").textContent();

    await row.click();
    await expect(detailSheet.getByRole("heading", { level: 2 })).toHaveText(
      title ?? "",
    );
    await expect(detailSheet).toHaveAttribute("data-stage", "half");
  } finally {
    server.close();
  }
});

/** 詳細のシートの、名前に `name` を含むタブを返す。 */
function detailTab(detailSheet: Locator, name: string): Locator {
  return detailSheet.locator("[data-detail-tabs] button", { hasText: name });
}

/** 中身がシートに収まるとき、最後の行の下端とシートの下端の間に空白が無いと見なす高さの上限（px）。 */
const BLANK_TOLERANCE_PX = 24;

test("中身が expanded の段に収まるタブを押すと、シートが中身の高さで止まって下に空白が残らず、年代とタグも見えたままになり、収まらないタブへ替えると expanded の段まで広がって隠れる", async ({
  page,
}) => {
  await withSeriesDetail(page, SHORT_SERIES_ID, async (detailSheet) => {
    const scroll = detailSheet.locator("[data-sheet-scroll]");
    const labels = detailSheet.getByRole("list", { name: "タグ", exact: true });
    const expectFitted = async (name: string) => {
      await detailTab(detailSheet, name).tap();
      await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

      const sheet = await getRect(detailSheet);
      const lastRow = await getRect(
        detailSheet.locator("section li:visible").last(),
      );

      expect(sheet.y, `${name} のシートの上端`).toBeGreaterThan(
        EXPANDED_SHEET_TOP_PX + TOP_TOLERANCE_PX,
      );
      expect(
        sheet.y + sheet.height - (lastRow.y + lastRow.height),
        `${name} の最後の行の下の空白`,
      ).toBeLessThanOrEqual(BLANK_TOLERANCE_PX);
      expect(
        await scroll.evaluate((el) => el.scrollHeight - el.clientHeight),
        `${name} でスクロールできる高さ`,
      ).toBe(0);
      expect(await isInsideSheet(labels, detailSheet)).toBe(true);
    };

    await expectFitted("エピソード");
    await expectFitted("近い主題");

    await detailTab(detailSheet, "同じ時代").tap();

    const sheet = await getRect(detailSheet);

    expect(
      Math.abs(sheet.y - EXPANDED_SHEET_TOP_PX),
      `同じ時代のシートの上端 ${sheet.y}`,
    ).toBeLessThanOrEqual(1);
    await expect
      .poll(async () => {
        const rect = await getRect(labels);

        return rect.y + rect.height - (await getRect(scroll)).y;
      })
      .toBeLessThanOrEqual(1);

    await expectFitted("エピソード");
  });
});

test("詳細のタブを指でタップしても、キーボードの操作のためのフォーカスの枠は出ない", async ({
  page,
}) => {
  await withSeriesDetail(page, SHORT_SERIES_ID, async (detailSheet) => {
    for (const name of ["エピソード", "近い主題", "同じ時代"]) {
      const tab = detailTab(detailSheet, name);

      await tab.tap();
      await expect(tab).toHaveAttribute("aria-pressed", "true");
      expect(
        await tab.evaluate((element) => element.matches(":focus-visible")),
        `${name} のタブ`,
      ).toBe(false);
    }
  });
});

test("タップの後にブラウザがマウスの動きも送って年表の行に載っても、スマホでは行の期間の帯を出さない", async ({
  page,
}) => {
  await withSeriesDetail(page, "lincoln", async (detailSheet) => {
    await detailTab(detailSheet, "同じ時代").tap();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");
    await detailSheet.locator("[data-timeline-row]").nth(1).hover();

    const band = detailSheet.getByTestId("timeline-hover-band");

    await expect(band).toHaveAttribute("data-visible", "true");
    // 現れる動きの途中の値を見ないよう、動きが終わってから確かめる。
    await band.evaluate((element) =>
      Promise.all(element.getAnimations().map(({ finished }) => finished)),
    );
    await expect(band).toHaveCSS("opacity", "0");
  });
});

test("同じ時代の年表を 2 行目の途中まで読み進めると、era の帯と目盛りと選択中の横棒がタブの行の下に留まり、選択中のカードと隠れ始めた行だけが薄くなる", async ({
  page,
}) => {
  const { width } = getViewport(page);

  test.skip(width >= 768, "シートはスマホの幅だけに置く");

  // 端末の高さでは年表の全体が収まり、2 行目まで読み進められないので、低い画面にする。
  await page.setViewportSize({ width, height: 480 });

  const server = await openExport(page, exportRoot(), {
    pagePath: "/?series=oda-nobunaga",
  });

  try {
    const detailSheet = page.getByTestId("detail-sheet");
    const tabs = detailSheet.locator("[data-detail-tabs]");

    await tabs.getByRole("button", { name: /同じ時代/ }).click();
    await expect(detailSheet).toHaveAttribute("data-stage", "expanded");

    const years = detailSheet.getByTestId("zoomed-era-years");
    const bar = detailSheet.locator("[data-selected-bar]");
    const rows = detailSheet.locator("[data-timeline-row]");

    const card = detailSheet.locator("[data-selected-card]");

    await expect(bar).not.toHaveAttribute("data-stuck");
    await expect(card).toHaveCSS("opacity", "1");

    // タブを押した後のスクロールの動きが残っている間は位置を上書きされるので、2 行目が横棒に掛かるまで繰り返す。
    await expect(async () => {
      const barRect = await getRect(bar);
      const rowRect = await getRect(rows.nth(1));

      await detailSheet
        .locator("[data-sheet-scroll]")
        .evaluate(
          (scroll, distance) => scroll.scrollBy({ top: distance }),
          rowRect.y - barRect.y + 10,
        );
      await expect(rows.nth(1)).toHaveAttribute("data-clipping", "", {
        timeout: 300,
      });
    }).toPass();

    await expect(bar).toHaveAttribute("data-stuck");
    await expect(card).toHaveCSS("opacity", "0.18");
    await expect(rows.nth(2)).not.toHaveAttribute("data-clipping");

    const tabsRect = await getRect(tabs);
    const headRect = await getRect(detailSheet.getByTestId("zoomed-era-head"));
    const yearsRect = await getRect(years);
    const barRect = await getRect(bar);

    expect(headRect.y, "留まった era の帯の囲みの上端").toBeCloseTo(
      tabsRect.y + tabsRect.height,
      0,
    );
    expect(barRect.y, "留まった横棒の上端").toBeCloseTo(
      yearsRect.y + yearsRect.height,
      0,
    );
  } finally {
    server.close();
  }
});
