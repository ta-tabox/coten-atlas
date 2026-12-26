/**
 * 検証するのは、ドラッグの記録から求める離したときの速さ、指を離した位置と速さから選ぶ段、端の段の外への抵抗、取っ手と中身のタップが移す段、キーボードの循環である。
 */

import { describe, expect, it } from "vitest";
import {
  addSheetDragSample,
  DETAIL_SHEET_STAGES,
  getBodyTapStage,
  getDragHeightPx,
  getHandleTapStage,
  getReleaseStage,
  getSheetReleaseVelocity,
  nextSheetStage,
  SHEET_EDGE_RESISTANCE,
  SHEET_FLICK_VELOCITY_PX_PER_MS,
  SHEET_STAGES,
  SHEET_VELOCITY_WINDOW_MS,
  type SheetStop,
} from "@/lib/sheet/sheet";

/** 画面の高さ 800px のときの、一覧のシートの段と高さ。 */
const STOPS: readonly SheetStop[] = [
  { stage: "collapsed", heightPx: 40 },
  { stage: "peek", heightPx: 160 },
  { stage: "half", heightPx: 400 },
  { stage: "expanded", heightPx: 712 },
];

const FAST = SHEET_FLICK_VELOCITY_PX_PER_MS * 2;
const SLOW = SHEET_FLICK_VELOCITY_PX_PER_MS / 2;

describe("getReleaseStage", () => {
  it("速く上へ動かして離すと、離した高さより上にある隣の段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 180, velocityPxPerMs: FAST }),
    ).toBe("half");
  });

  it("速く下へ動かして離すと、離した高さより下にある隣の段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 380, velocityPxPerMs: -FAST }),
    ).toBe("peek");
  });

  it("ゆっくり離すと、動いた向きに関わらず、離した高さに最も近い段を返す", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 300, velocityPxPerMs: SLOW }),
    ).toBe("half");
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 250, velocityPxPerMs: -SLOW }),
    ).toBe("peek");
  });

  it("一番高い段より上で速く上へ離しても、一番低い段より下で速く下へ離しても、端の段の外へは動かさない", () => {
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 750, velocityPxPerMs: FAST }),
    ).toBe("expanded");
    expect(
      getReleaseStage({ stops: STOPS, heightPx: 20, velocityPxPerMs: -FAST }),
    ).toBe("collapsed");
  });

  it("collapsed の段を持たない詳細のシートは、下げきって速く下へ離しても peek の段で止まる", () => {
    const detailStops = STOPS.filter((stop) =>
      DETAIL_SHEET_STAGES.includes(stop.stage),
    );

    expect(
      getReleaseStage({
        stops: detailStops,
        heightPx: 60,
        velocityPxPerMs: -FAST,
      }),
    ).toBe("peek");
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
  it("peek と half の段では expanded の段へ広げ、expanded の段では half の段へ戻す", () => {
    expect(getHandleTapStage("peek")).toBe("expanded");
    expect(getHandleTapStage("half")).toBe("expanded");
    expect(getHandleTapStage("expanded")).toBe("half");
  });

  it("collapsed の段では peek の段へ広げる", () => {
    expect(getHandleTapStage("collapsed")).toBe("peek");
  });
});

describe("getBodyTapStage", () => {
  it("peek と half の段では expanded の段へ広げる", () => {
    expect(getBodyTapStage("peek")).toBe("expanded");
    expect(getBodyTapStage("half")).toBe("expanded");
  });

  it("closed と expanded の段では段を変えない", () => {
    expect(getBodyTapStage("collapsed")).toBe("collapsed");
    expect(getBodyTapStage("expanded")).toBe("expanded");
  });
});

describe("nextSheetStage", () => {
  it("一覧のシートの段を低い方から 1 段ずつ上がり、expanded からは collapsed へ戻る", () => {
    expect(nextSheetStage("collapsed", SHEET_STAGES)).toBe("peek");
    expect(nextSheetStage("peek", SHEET_STAGES)).toBe("half");
    expect(nextSheetStage("half", SHEET_STAGES)).toBe("expanded");
    expect(nextSheetStage("expanded", SHEET_STAGES)).toBe("collapsed");
  });

  it("詳細のシートの段では、expanded から collapsed でなく peek へ戻る", () => {
    expect(nextSheetStage("expanded", DETAIL_SHEET_STAGES)).toBe("peek");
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
