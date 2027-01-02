/**
 * `mapRef` に、フックが呼ぶ地図の関数だけを持つ偽の地図を渡し、フックが設定した feature-state と、返すクラスターを見る。
 * `requestAnimationFrame` は呼ばれたフレームの関数を溜めるだけの偽物に差し替え、テストが時刻を渡して 1 フレームずつ進める。
 */

import { act, renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useClusterPresence } from "@/components/map/motion/use-cluster-presence";
import type { LocusCluster } from "@/lib/map/clusters";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import { PRESENCE_STATE } from "@/lib/map/layers/point-presence";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

const setFeatureState = vi.fn();
const removeFeatureState = vi.fn();
/** 偽の地図の source を返す関数で、テストが undefined を返させて source の無いスタイルを作る。 */
const getSource = vi.fn((): unknown => ({}));
const fakeMap = { getSource, setFeatureState, removeFeatureState };
const mapRef = { current: { getMap: () => fakeMap } as unknown as MapRef };

/** `id` のクラスターを 1 つ作る。 */
function getCluster(id: string): LocusCluster {
  return { id, coordinates: [0, 0], locusIds: id.split("|"), seriesIds: [] };
}

const AB = getCluster("a|b");
const CD = getCluster("c|d");

/** `requestAnimationFrame` に渡され、まだ呼んでいないフレームの関数。 */
let pendingFrames: FrameRequestCallback[] = [];

/** 溜まったフレームの関数を、時刻 `now`（ミリ秒）を渡して一度ずつ呼ぶ。 */
function runFramesAt(now: number): void {
  const frames = pendingFrames;

  pendingFrames = [];
  act(() => {
    for (const frame of frames) {
      frame(now);
    }
  });
}

/** `setFeatureState` へ、クラスター `id` に最後に渡した倍率を返す。 */
function getLastScale(id: string): number | undefined {
  return setFeatureState.mock.calls
    .filter(([target]) => target.id === id)
    .at(-1)?.[1][PRESENCE_STATE.scale];
}

/** `clusters` を渡してフックを描画し、`rerender` で次の描画のクラスターを渡せるようにする。 */
function renderPresence(clusters: LocusCluster[]) {
  return renderHook(
    ({ clusters: current }: { clusters: LocusCluster[] }) =>
      useClusterPresence({ mapRef, clusters: current }),
    { initialProps: { clusters } },
  );
}

beforeEach(() => {
  pendingFrames = [];
  vi.clearAllMocks();
  getSource.mockReturnValue({});
  vi.spyOn(performance, "now").mockReturnValue(0);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false })),
  );
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((frame: FrameRequestCallback) => {
      pendingFrames.push(frame);

      return pendingFrames.length;
    }),
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useClusterPresence", () => {
  it("最初の描画では動きを始めない", () => {
    const { result } = renderPresence([AB]);

    expect(result.current).toEqual([AB]);
    expect(setFeatureState).not.toHaveBeenCalled();
  });

  it("新しく現れたクラスターの大きさを 0 から始め、動き終えたら倍率を外す", () => {
    const { rerender } = renderPresence([AB]);

    rerender({ clusters: [AB, CD] });

    expect(getLastScale(CD.id)).toBe(0);

    runFramesAt(MOTION_TOKENS["duration-tap"]);

    expect(getLastScale(CD.id)).toBe(1);
    expect(removeFeatureState).toHaveBeenCalledWith(
      { source: CLUSTER_SOURCE_ID, id: CD.id },
      PRESENCE_STATE.scale,
    );
  });

  it("消えたクラスターを、縮み終えるまで描くクラスターに残し、縮み終えたら外す", () => {
    const { result, rerender } = renderPresence([AB, CD]);

    rerender({ clusters: [AB] });

    expect(result.current.map(({ id }) => id)).toEqual([AB.id, CD.id]);

    runFramesAt(100);

    expect(getLastScale(CD.id)).toBeLessThan(1);

    runFramesAt(MOTION_TOKENS["duration-tap"]);

    expect(result.current.map(({ id }) => id)).toEqual([AB.id]);
  });

  it("動きを減らす設定の端末では動きを始めず、消えたクラスターをすぐ外す", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    const { result, rerender } = renderPresence([AB, CD]);

    rerender({ clusters: [AB] });

    expect(result.current).toEqual([AB]);
    expect(setFeatureState).not.toHaveBeenCalled();
  });

  it("クラスターの source が無いスタイルでは、動きを始めない", () => {
    getSource.mockReturnValue(undefined);
    const { result, rerender } = renderPresence([AB]);

    rerender({ clusters: [AB, CD] });

    expect(result.current).toEqual([AB, CD]);
    expect(setFeatureState).not.toHaveBeenCalled();
  });
});
