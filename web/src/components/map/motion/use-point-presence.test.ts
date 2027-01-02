/**
 * `mapRef` に、フックが呼ぶ地図の関数だけを持つ偽の地図を渡し、フックが設定した feature-state と filter を見る。
 * `requestAnimationFrame` は呼ばれたフレームの関数を溜めるだけの偽物に差し替え、テストが時刻を渡して 1 フレームずつ進める。
 */

import { renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePointPresence } from "@/components/map/motion/use-point-presence";
import { PRESENCE_STATE } from "@/lib/map/layers/point-presence";
import {
  type LocusColor,
  SELECTED_ABOVE_CLUSTER_LAYER_IDS,
} from "@/lib/map/layers/series-circle";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

const setFeatureState = vi.fn();
const removeFeatureState = vi.fn();
const setFilter = vi.fn();
/** 偽の地図の source を返す関数で、テストが undefined を返させて source の無いスタイルを作る。 */
const getSource = vi.fn((): unknown => ({}));
const fakeMap = {
  getLayer: () => ({}),
  getSource,
  setFeatureState,
  removeFeatureState,
  setFilter,
  setPaintProperty: vi.fn(),
};

const mapRef = { current: { getMap: () => fakeMap } as unknown as MapRef };

const SPARTA: LocusColor = { id: "sparta-city", color: "#8c4a32" };
const ATHENS: LocusColor = { id: "athens-city", color: "#ad7e6c" };

type Props = { locusColors: LocusColor[]; selectedSeriesId: string | null };

/** `props` を渡してフックを描画し、`rerender` で次の描画の事物を渡せるようにする。 */
function renderPresence(props: Props) {
  return renderHook(
    ({ locusColors, selectedSeriesId }: Props) =>
      usePointPresence({ mapRef, locusColors, selectedSeriesId }),
    { initialProps: props },
  );
}

/** `requestAnimationFrame` に渡され、まだ呼んでいないフレームの関数。 */
let pendingFrames: FrameRequestCallback[] = [];

/** 溜まったフレームの関数を、時刻 `now`（ミリ秒）を渡して一度ずつ呼ぶ。 */
function runFramesAt(now: number): void {
  const frames = pendingFrames;

  pendingFrames = [];
  frames.forEach((frame) => {
    frame(now);
  });
}

/** `prefers-reduced-motion` の照会に `reduced` を返す `matchMedia` を設定する。 */
function setReducedMotion(reduced: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduced })),
  );
}

/** `setFeatureState` へ、事物 `id` に最後に渡した状態を返す。 */
function getLastState(id: string): Record<string, number> | undefined {
  return setFeatureState.mock.calls
    .filter(([target]) => target.id === id)
    .at(-1)?.[1];
}

/** `setFilter` へ、芯のレイヤに最後に渡した filter の事物の id を返す。 */
function lastFilteredIds(): unknown {
  return setFilter.mock.calls
    .filter(([layerId]) => layerId === SERIES_CIRCLE_LAYER.id)
    .at(-1)?.[1][2][1];
}

beforeEach(() => {
  pendingFrames = [];
  vi.clearAllMocks();
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((frame: FrameRequestCallback) => {
      pendingFrames.push(frame);

      return pendingFrames.length;
    }),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  setReducedMotion(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("usePointPresence", () => {
  it("最初の描画では、描く事物があっても動きを始めない", () => {
    renderPresence({ locusColors: [SPARTA], selectedSeriesId: null });

    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(setFeatureState).not.toHaveBeenCalled();
  });

  it("era の窓が変わって現れた事物を、大きさ 0 から広げ、輪を外へ薄れさせる", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA, ATHENS], selectedSeriesId: null });

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.scale]).toBeCloseTo(0);

    runFramesAt(100);

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.scale]).toBeGreaterThan(0);
    expect(
      getLastState(ATHENS.id)?.[PRESENCE_STATE.ringOpacity],
    ).toBeGreaterThan(0);
    expect(getLastState(SPARTA.id)).toBeUndefined();
  });

  it("選択が変わって現れた事物は、広げるだけで輪を出さない", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA, ATHENS], selectedSeriesId: "sparta" });
    runFramesAt(100);

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.ringOpacity]).toBe(0);
  });

  it("選択中のシリーズがあるとき、消えていく事物を足した filter からも、選択中のシリーズの事物を除く", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: "sparta",
    });

    rerender({ locusColors: [SPARTA], selectedSeriesId: "sparta" });

    const filter = setFilter.mock.calls
      .filter(([layerId]) => layerId === SERIES_CIRCLE_LAYER.id)
      .at(-1)?.[1];

    expect(filter?.at(-1)).toEqual(["!=", ["get", "seriesId"], "sparta"]);
  });

  it("選択中のシリーズの事物が消えるとき、縮み終えるまでクラスターの上のレイヤの filter に残す", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: "sparta",
    });

    rerender({ locusColors: [ATHENS], selectedSeriesId: "sparta" });

    const getIds = (layerId: string): unknown =>
      setFilter.mock.calls
        .filter(([id]) => id === layerId)
        .at(-1)?.[1][1][2][1];

    expect(getIds(SELECTED_ABOVE_CLUSTER_LAYER_IDS.core)).toEqual([
      ATHENS.id,
      SPARTA.id,
    ]);
  });

  it("事物が縮む途中でシリーズを選択すると、縮み終えた後の filter も、選択したシリーズの事物を除く", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA], selectedSeriesId: null });
    rerender({ locusColors: [SPARTA], selectedSeriesId: "sparta" });
    runFramesAt(MOTION_TOKENS["duration-tap"]);

    const filter = setFilter.mock.calls
      .filter(([layerId]) => layerId === SERIES_CIRCLE_LAYER.id)
      .at(-1)?.[1];

    expect(filter?.at(-1)).toEqual(["!=", ["get", "seriesId"], "sparta"]);
  });

  it("消えた事物を、縮み終えるまで filter に残し、縮み終えたら filter から外す", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA], selectedSeriesId: null });

    expect(lastFilteredIds()).toEqual([SPARTA.id, ATHENS.id]);

    runFramesAt(100);

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.scale]).toBeLessThan(1);

    runFramesAt(MOTION_TOKENS["duration-tap"]);

    expect(lastFilteredIds()).toEqual([SPARTA.id]);
    expect(pendingFrames).toHaveLength(0);
  });

  it("縮み終えた事物の大きさ 0 は、filter から外れるのを待ってから外す", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    const { rerender } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA], selectedSeriesId: null });
    runFramesAt(MOTION_TOKENS["duration-tap"]);

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.scale]).toBeCloseTo(0);
    expect(removeFeatureState).not.toHaveBeenCalled();

    vi.runAllTimers();
    vi.useRealTimers();

    expect(removeFeatureState).toHaveBeenCalledWith(
      { source: expect.any(String), id: ATHENS.id },
      PRESENCE_STATE.scale,
    );
  });

  it("スタイルの読み直しで source が無くなったら、feature-state を設定せずにフレームの繰り返しを止める", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA, ATHENS], selectedSeriesId: null });
    setFeatureState.mockClear();
    getSource.mockReturnValueOnce(undefined);
    runFramesAt(100);

    expect(setFeatureState).not.toHaveBeenCalled();
    expect(pendingFrames).toHaveLength(0);
  });

  it("輪を出して現れる途中で窓から外れた事物は、縮め始めると同時に輪を消す", () => {
    const { rerender } = renderPresence({
      locusColors: [SPARTA],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA, ATHENS], selectedSeriesId: null });
    runFramesAt(100);

    expect(
      getLastState(ATHENS.id)?.[PRESENCE_STATE.ringOpacity],
    ).toBeGreaterThan(0);

    rerender({ locusColors: [SPARTA], selectedSeriesId: null });
    runFramesAt(150);

    expect(getLastState(ATHENS.id)?.[PRESENCE_STATE.ringOpacity]).toBe(0);
  });

  it("地図を外すと、消え終えた事物の大きさ 0 を外すのを取り消す", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const { rerender, unmount } = renderPresence({
      locusColors: [SPARTA, ATHENS],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [SPARTA], selectedSeriesId: null });
    runFramesAt(MOTION_TOKENS["duration-tap"]);
    unmount();
    vi.runAllTimers();
    vi.useRealTimers();

    expect(removeFeatureState).not.toHaveBeenCalled();
  });

  it("prefers-reduced-motion が有効なら、事物が現れても消えても動きを始めず、filter も feature-state も設定しない", () => {
    setReducedMotion(true);

    const { rerender } = renderPresence({
      locusColors: [SPARTA],
      selectedSeriesId: null,
    });

    rerender({ locusColors: [ATHENS], selectedSeriesId: null });

    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(setFeatureState).not.toHaveBeenCalled();
    expect(setFilter).not.toHaveBeenCalled();
  });
});
