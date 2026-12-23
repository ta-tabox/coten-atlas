/**
 * 検証するのは、ドラッグの記録から求める離したときの速さ、指を離した位置と速さから選ぶ段、端の段の外への抵抗、取っ手と中身のタップが移す段、キーボードの循環である。
 */

import { describe, expect, it } from "vitest";
import {
  addSheetDragSample,
  DETAIL_SHEET_STAGES,
  fitFullHeightPx,
  fullHeightPx,
  getBodyTapStage,
  getDragHeightPx,
  getHandleTapStage,
  getReleaseStage,
  getSheetReleaseVelocity,
  listHeightPx,
  nextSheetStage,
  SHEET_EDGE_RESISTANCE,
  SHEET_FLICK_VELOCITY_PX_PER_MS,
  SHEET_STAGES,
  SHEET_VELOCITY_WINDOW_MS,
  type SheetStop,
} from "@/lib/map/sheet";

/** 画面の高さ 800px のときの、一覧のシートの段と高さ。 */
const STOPS: readonly SheetStop[] = [
  { stage: "closed", heightPx: 40 },
  { stage: "era", heightPx: 160 },
  { stage: "list", heightPx: 400 },
  { stage: "full", heightPx: 712 },
];

const FAST = SHEET_FLICK_VELOCITY_PX_PER_MS * 2;
const SLOW = SHEET_FLICK_VELOCITY_PX_PER_MS / 2;

describe("getReleaseStage", () => {
  it("速く上へ動かして離すと、離した高さより上にある隣の段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 180, velocityPxPerMs: FAST }),
    ).toBe("list");
  });

  it("速く下へ動かして離すと、離した高さより下にある隣の段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 380, velocityPxPerMs: -FAST }),
    ).toBe("era");
  });

  it("ゆっくり離すと、動いた向きに関わらず、離した高さに最も近い段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 300, velocityPxPerMs: SLOW }),
    ).toBe("list");
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 250, velocityPxPerMs: -SLOW }),
    ).toBe("era");
  });

  it("一番高い段より上で速く上へ離しても、一番低い段より下で速く下へ離しても、端の段の外へは動かさない", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 750, velocityPxPerMs: FAST }),
    ).toBe("full");
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 20, velocityPxPerMs: -FAST }),
    ).toBe("closed");
  });

  it("closed の段を持たない詳細のシートは、下げきって速く下へ離しても era の段で止まる", () => {
    const detailStops = STOPS.filter((stop) =>
      DETAIL_SHEET_STAGES.includes(stop.stage),
    );

    expect(
      getReleaseStage({
        stops: detailStops,
        heightPx: 60,
        velocityPxPerMs: -FAST,
      }),
    ).toBe("era");
  });
});

describe("getDragHeightPx", () => {
  it("一番低い段と一番高い段の間では、指の位置から求めた高さをそのまま返す", () => {
    expect(getDragHeightPx(300, 40, 712)).toBe(300);
  });

  it("一番高い段より上では、外へ出た分の一部だけ外へ出す", () => {
    expect(getDragHeightPx(812, 40, 712)).toBeCloseTo(
      712 + 100 * SHEET_EDGE_RESISTANCE,
    );
  });

  it("一番低い段より下では、外へ出た分の一部だけ外へ出す", () => {
    expect(getDragHeightPx(10, 40, 712)).toBeCloseTo(
      40 - 30 * SHEET_EDGE_RESISTANCE,
    );
  });
});

describe("getHandleTapStage", () => {
  it("era と list の段では full の段へ広げ、full の段では list の段へ戻す", () => {
    expect(getHandleTapStage("era")).toBe("full");
    expect(getHandleTapStage("list")).toBe("full");
    expect(getHandleTapStage("full")).toBe("list");
  });

  it("closed の段では era の段へ広げる", () => {
    expect(getHandleTapStage("closed")).toBe("era");
  });
});

describe("getBodyTapStage", () => {
  it("era と list の段では full の段へ広げる", () => {
    expect(getBodyTapStage("era")).toBe("full");
    expect(getBodyTapStage("list")).toBe("full");
  });

  it("closed と full の段では段を変えない", () => {
    expect(getBodyTapStage("closed")).toBe("closed");
    expect(getBodyTapStage("full")).toBe("full");
  });
});

describe("nextSheetStage", () => {
  it("一覧のシートの段を低い方から 1 段ずつ上がり、full からは closed へ戻る", () => {
    expect(nextSheetStage("closed", SHEET_STAGES)).toBe("era");
    expect(nextSheetStage("era", SHEET_STAGES)).toBe("list");
    expect(nextSheetStage("list", SHEET_STAGES)).toBe("full");
    expect(nextSheetStage("full", SHEET_STAGES)).toBe("closed");
  });

  it("詳細のシートの段では、full から closed でなく era へ戻る", () => {
    expect(nextSheetStage("full", DETAIL_SHEET_STAGES)).toBe("era");
  });
});

describe("listHeightPx", () => {
  it("画面の高さの半分を返す", () => {
    expect(listHeightPx(800)).toBe(400);
  });
});

describe("fullHeightPx", () => {
  it("画面の高さから、ルートの文字の大きさ 16px の 5.5 倍を差し引いた高さを返す", () => {
    expect(fullHeightPx(800, 16)).toBe(712);
  });

  it("ルートの文字の大きさが変わると、上端に残す高さも比例して変わる", () => {
    expect(fullHeightPx(800, 20)).toBe(690);
  });
});

describe("fitFullHeightPx", () => {
  it.each([
    { name: "上限と同じ高さの中身なら、上限", contentPx: 712, expected: 712 },
    { name: "上限を超える中身なら、上限", contentPx: 713, expected: 712 },
    { name: "上限より低い中身なら、中身", contentPx: 500, expected: 500 },
    {
      name: "list の段より低い中身なら、list の段",
      contentPx: 300,
      expected: 400,
    },
  ])("$nameの高さを返す", ({ contentPx, expected }) => {
    expect(fitFullHeightPx({ contentPx, listPx: 400, maxPx: 712 })).toBe(
      expected,
    );
  });
});

describe("addSheetDragSample", () => {
  it("新しい記録を末尾に足し、その時刻から窓の時間より前の記録を除く", () => {
    const samples = [
      { heightPx: 100, time: 0 },
      { heightPx: 120, time: 50 },
    ];

    expect(
      addSheetDragSample(samples, {
        heightPx: 140,
        time: SHEET_VELOCITY_WINDOW_MS + 10,
      }),
    ).toEqual([
      { heightPx: 120, time: 50 },
      { heightPx: 140, time: SHEET_VELOCITY_WINDOW_MS + 10 },
    ]);
  });
});

describe("getSheetReleaseVelocity", () => {
  it("窓の時間の中の最初と最後の記録の高さの差を、最初の記録から離すまでの時間で割った速さを返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [
          { heightPx: 100, time: 0 },
          { heightPx: 110, time: 10 },
          { heightPx: 140, time: 40 },
        ],
        releaseTime: 40,
      }),
    ).toBe(1);
  });

  it("下へ動かしたときは負の速さを返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [
          { heightPx: 300, time: 0 },
          { heightPx: 280, time: 40 },
        ],
        releaseTime: 40,
      }),
    ).toBe(-0.5);
  });

  it("速く動かした後に窓の時間より長く止めてから離すと 0 を返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [
          { heightPx: 100, time: 0 },
          { heightPx: 140, time: 40 },
        ],
        releaseTime: 40 + SHEET_VELOCITY_WINDOW_MS + 1,
      }),
    ).toBe(0);
  });

  it("速く動かした後に少し止めてから離すと、止めていた時間の分だけ遅い速さを返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [
          { heightPx: 100, time: 0 },
          { heightPx: 140, time: 40 },
        ],
        releaseTime: 80,
      }),
    ).toBe(0.5);
  });

  it("記録が 1 つしか無ければ 0 を返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [{ heightPx: 100, time: 0 }],
        releaseTime: 0,
      }),
    ).toBe(0);
  });

  it("最初の記録と離した時刻が同じなら 0 を返す", () => {
    expect(
      getSheetReleaseVelocity({
        samples: [
          { heightPx: 100, time: 5 },
          { heightPx: 200, time: 5 },
        ],
        releaseTime: 5,
      }),
    ).toBe(0);
  });
});
