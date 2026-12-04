/**
 * `currentWindowPositions`・`currentWindow`・`eraWindowOf`・`overlapRatio`・`fadeOpacity` の戻り値を検証する。
 *
 * 窓も `timeRange` も両端を含む閉区間なので、端の 1 年を数えるかどうかで結果が変わる。
 * 窓の外側に接するだけの `timeRange` と、端の 1 年だけ重なる `timeRange` を並べて置く。
 */

import { describe, expect, it } from "vitest";
import {
  type CurrentWindow,
  currentWindow,
  currentWindowPositions,
  eraWindowOf,
  fadeOpacity,
  lockedWindowOf,
  overlapRatio,
  windowPositionsOf,
} from "@/lib/era/window";
import { ERA_END_PRESENT, parseEras } from "@/lib/schema/era";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** `docs/ARCHITECTURE.md` §3 が挙げている 7 区分。 */
const ERAS = parseEras([
  { id: "prehistory", label: "先史", start: -10000, end: -800 },
  { id: "ancient", label: "古代", start: -800, end: 550 },
  { id: "medieval", label: "中世", start: 550, end: 1450 },
  { id: "earlymodern", label: "近世", start: 1450, end: 1800 },
  { id: "modern19", label: "19世紀", start: 1800, end: 1900 },
  { id: "modern20a", label: "〜WWII", start: 1900, end: 1945 },
  { id: "modern20b", label: "戦後", start: 1945, end: ERA_END_PRESENT },
]);

/** `modern20b`（戦後）の右端に置く年。 */
const PRESENT_END = 2026;

/** `modern19`（1800〜1900）の真ん中に取った窓。 */
const WINDOW_IN_19C: CurrentWindow = { start: 1825, end: 1875 };

/** `position` の周りのカレントウィンドウを、`ERAS` と `PRESENT_END` で求めて返す。 */
function windowAt(position: number): CurrentWindow {
  return currentWindow({ position, eras: ERAS, presentEnd: PRESENT_END });
}

describe("currentWindowPositions", () => {
  it("区間の真ん中では、その区間の幅の半分を位置で取る", () => {
    const positions = currentWindowPositions({
      position: 4.5 / 7,
      eras: ERAS,
    });

    expect(positions.start).toBeCloseTo(4.25 / 7);
    expect(positions.end).toBeCloseTo(4.75 / 7);
  });

  it("era 空間の端では、外へ出た窓の端を 0 と 1 へ丸める", () => {
    expect(currentWindowPositions({ position: 0, eras: ERAS }).start).toBe(0);
    expect(currentWindowPositions({ position: 1, eras: ERAS }).end).toBe(1);
  });
});

describe("currentWindow", () => {
  it("区間の真ん中では、その区間の幅の半分を取る", () => {
    expect(windowAt(4.5 / 7)).toEqual(WINDOW_IN_19C);
  });

  it("同じ幅でも、era が変われば跨る年数が変わる", () => {
    // 先史は 9200 年幅なので、19 世紀の 50 年に対して 4600 年の窓になる。
    expect(windowAt(0.5 / 7)).toEqual({
      start: -7700,
      end: -3100,
    });
  });

  it("era 空間の端では、窓の端が外へ出るぶん狭くなる", () => {
    expect(windowAt(0)).toEqual({
      start: -10000,
      end: -7700,
    });
  });
});

describe("eraWindowOf", () => {
  /** `timeRange` の年を持つシリーズを 1 件作る。 */
  function seriesOf(timeRange: Series["timeRange"]): Series {
    return {
      id: "selected",
      title: "selected",
      season: 1,
      anchor: ANCHOR_UNLOCATED,
      timeRange,
      region: "ヨーロッパ",
      links: {},
      tags: ["人物"],
    };
  }

  const POSITION_IN_19C = 4.5 / 7;

  it("選択中のシリーズが時期を持てば、スライダーの位置によらずその timeRange を窓にする", () => {
    const sparta = seriesOf({ start: -900, end: -200 });

    expect(
      eraWindowOf({
        position: POSITION_IN_19C,
        eras: ERAS,
        presentEnd: PRESENT_END,
        selectedSeries: sparta,
      }),
    ).toEqual({ start: -900, end: -200 });
  });

  it("選択が無ければ、スライダーの位置の周りのカレントウィンドウを返す", () => {
    expect(
      eraWindowOf({
        position: POSITION_IN_19C,
        eras: ERAS,
        presentEnd: PRESENT_END,
        selectedSeries: null,
      }),
    ).toEqual(windowAt(POSITION_IN_19C));
  });

  it("選択中のシリーズが時期を持たなければ、スライダーの位置の周りのカレントウィンドウを返す", () => {
    expect(
      eraWindowOf({
        position: POSITION_IN_19C,
        eras: ERAS,
        presentEnd: PRESENT_END,
        selectedSeries: seriesOf(TIME_RANGE_UNTIMED),
      }),
    ).toEqual(windowAt(POSITION_IN_19C));
  });
});

describe("windowPositionsOf", () => {
  it("年の範囲の両端を、その年を含む区間の中の位置にする", () => {
    const positions = windowPositionsOf({
      window: { start: 1800, end: 1900 },
      eras: ERAS,
      presentEnd: PRESENT_END,
    });

    expect(positions.start).toBeCloseTo(4 / 7);
    expect(positions.end).toBeCloseTo(5 / 7);
  });
});

describe("lockedWindowOf", () => {
  const WINDOW: CurrentWindow = { start: -900, end: -200 };

  it("シリーズを選んでいれば、渡した年の範囲を返す", () => {
    const selected = {
      id: "sparta",
      title: "スパルタ",
      season: 1,
      anchor: ANCHOR_UNLOCATED,
      timeRange: WINDOW,
      region: "ヨーロッパ",
      links: {},
      tags: ["人物"],
    } satisfies Series;

    expect(lockedWindowOf(selected, WINDOW)).toEqual(WINDOW);
  });

  it("選択が無ければ null を返す", () => {
    expect(lockedWindowOf(null, WINDOW)).toBeNull();
  });
});

describe("overlapRatio", () => {
  it("start と end が同じシリーズは、その 1 年を含む窓で 1.0 になる", () => {
    expect(overlapRatio(WINDOW_IN_19C, { start: 1850, end: 1850 })).toBe(1);
  });

  it("窓を覆い尽くすシリーズも 1.0 になる", () => {
    expect(overlapRatio(WINDOW_IN_19C, { start: 1000, end: 1990 })).toBe(1);
  });

  it("窓と重ならないシリーズは 0 になる", () => {
    expect(overlapRatio(WINDOW_IN_19C, { start: 1900, end: 1950 })).toBe(0);
  });

  it("窓の外側に接するだけのシリーズも 0 になる", () => {
    expect(overlapRatio(WINDOW_IN_19C, { start: 1876, end: 1900 })).toBe(0);
    expect(overlapRatio(WINDOW_IN_19C, { start: 1700, end: 1824 })).toBe(0);
  });

  it("窓の端の 1 年だけ重なるシリーズは、その 1 年ぶんになる", () => {
    // 窓は 51 年、シリーズは 26 年なので、短い方の 26 年が分母になる。
    expect(overlapRatio(WINDOW_IN_19C, { start: 1875, end: 1900 })).toBe(
      1 / 26,
    );
  });

  it("窓の半分に重なるシリーズは 0.5 前後になる", () => {
    // 1850〜1875 の 26 年が、51 年の窓のうちに入る。
    expect(overlapRatio(WINDOW_IN_19C, { start: 1850, end: 1900 })).toBe(
      26 / 51,
    );
  });
});

describe("fadeOpacity", () => {
  it("両端は 0 と 1 のまま、真ん中も動かさない", () => {
    expect(fadeOpacity(0)).toBe(0);
    expect(fadeOpacity(1)).toBe(1);
    expect(fadeOpacity(0.5)).toBe(0.5);
  });

  it("両端の近くでは、重なり率より緩やかに動く", () => {
    expect(fadeOpacity(0.1)).toBeLessThan(0.1);
    expect(fadeOpacity(0.9)).toBeGreaterThan(0.9);
  });

  it("0..1 の外を渡したら 0 と 1 を返す", () => {
    expect(fadeOpacity(-1)).toBe(0);
    expect(fadeOpacity(2)).toBe(1);
  });
});
