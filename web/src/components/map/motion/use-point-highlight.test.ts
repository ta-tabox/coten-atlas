/**
 * `mapRef` に、フックが呼ぶ地図の関数だけを持つ偽の地図を渡し、フックが設定して外した feature-state を見る。
 * `requestAnimationFrame` は呼ばれたフレームの関数を溜めるだけの偽物に差し替え、テストが時刻を渡して 1 フレームずつ進める。
 */

import { renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePointHighlight } from "@/components/map/motion/use-point-highlight";
import type { HighlightTarget } from "@/lib/map/highlight-targets";
import { CLUSTER_SOURCE_ID } from "@/lib/map/layers/cluster";
import {
  HIGHLIGHT_SCALE_STATE,
  HIGHLIGHTED_SCALE,
} from "@/lib/map/layers/point-highlight";
import { SERIES_SOURCE_ID } from "@/lib/map/layers/shared";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

const setFeatureState = vi.fn();
const removeFeatureState = vi.fn();
/** 偽の地図の source を返す関数で、テストが undefined を返させて source の無いスタイルを作る。 */
const getSource = vi.fn((): unknown => ({}));
const fakeMap = { getSource, setFeatureState, removeFeatureState };
const mapRef = { current: { getMap: () => fakeMap } as unknown as MapRef };

const POINT: HighlightTarget = { source: SERIES_SOURCE_ID, id: "sparta" };
const CLUSTER: HighlightTarget = { source: CLUSTER_SOURCE_ID, id: "a|b" };

/** `requestAnimationFrame` に渡され、まだ呼んでいないフレームの関数。 */
let pendingFrames: FrameRequestCallback[] = [];

/** 溜まったフレームの関数を、時刻 `now`（ミリ秒）を渡して一度ずつ呼ぶ。 */
function runFramesAt(now: number): void {
  const frames = pendingFrames;

  pendingFrames = [];

  for (const frame of frames) {
    frame(now);
  }
}

/** `setFeatureState` へ、`target` に最後に渡した倍率を返す。 */
function getLastScale(target: HighlightTarget): number | undefined {
  return setFeatureState.mock.calls
    .filter(([{ source, id }]) => source === target.source && id === target.id)
    .at(-1)?.[1][HIGHLIGHT_SCALE_STATE];
}

/** `targets` を渡してフックを描画し、`rerender` で次の描画の `targets` を渡せるようにする。 */
function renderHighlight(targets: HighlightTarget[]) {
  return renderHook(
    ({ targets: current }: { targets: HighlightTarget[] }) =>
      usePointHighlight({ mapRef, targets: current }),
    { initialProps: { targets } },
  );
}

/** 端末の動きを減らす設定を `isReduced` にする。 */
function setReducedMotion(isReduced: boolean): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: isReduced })),
  );
}

beforeEach(() => {
  pendingFrames = [];
  vi.clearAllMocks();
  getSource.mockReturnValue({});
  vi.spyOn(performance, "now").mockReturnValue(0);
  setReducedMotion(false);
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

describe("usePointHighlight", () => {
  it("目立たせるものが無ければ、地図に触れない", () => {
    renderHighlight([]);

    expect(pendingFrames).toHaveLength(0);
    expect(setFeatureState).not.toHaveBeenCalled();
  });

  it.each([
    { name: "点", target: POINT },
    { name: "クラスター", target: CLUSTER },
  ])(
    "$name を目立たせ、動き終えたら大きさを保ったままフレームの繰り返しを止める",
    ({ target }) => {
      renderHighlight([target]);
      runFramesAt(200);

      expect(getLastScale(target)).toBeGreaterThan(HIGHLIGHTED_SCALE);

      runFramesAt(MOTION_TOKENS["duration-tap"]);

      expect(getLastScale(target)).toBeCloseTo(HIGHLIGHTED_SCALE);
      expect(pendingFrames).toHaveLength(0);
      expect(removeFeatureState).not.toHaveBeenCalled();
    },
  );

  it("目立たせるものから外れると、その時の大きさから元へ戻し、戻り終えたら倍率だけを外す", () => {
    const { rerender } = renderHighlight([POINT]);

    runFramesAt(200);

    const scale = getLastScale(POINT) ?? Number.NaN;

    vi.mocked(performance.now).mockReturnValue(200);
    rerender({ targets: [] });
    runFramesAt(200);

    expect(getLastScale(POINT)).toBeCloseTo(scale);

    runFramesAt(200 + MOTION_TOKENS["duration-release"]);

    expect(removeFeatureState).toHaveBeenCalledWith(
      POINT,
      HIGHLIGHT_SCALE_STATE,
    );
    expect(pendingFrames).toHaveLength(0);
  });

  it("中身が同じ新しい配列で描き直しても、動きを始め直さない", () => {
    const { rerender } = renderHighlight([POINT]);

    runFramesAt(MOTION_TOKENS["duration-tap"]);
    rerender({ targets: [{ ...POINT }] });

    expect(pendingFrames).toHaveLength(0);
  });

  it("点がクラスターに入ると、クラスターを目立たせて点を元へ戻す", () => {
    const { rerender } = renderHighlight([POINT]);

    runFramesAt(0);
    rerender({ targets: [CLUSTER] });
    runFramesAt(MOTION_TOKENS["duration-tap"]);

    expect(getLastScale(CLUSTER)).toBeCloseTo(HIGHLIGHTED_SCALE);
    expect(removeFeatureState).toHaveBeenCalledWith(
      POINT,
      HIGHLIGHT_SCALE_STATE,
    );
  });

  it("動きを減らす設定の端末では、動きを始めずに大きさだけをすぐ切り替える", () => {
    setReducedMotion(true);

    const { rerender } = renderHighlight([POINT]);

    expect(getLastScale(POINT)).toBeCloseTo(HIGHLIGHTED_SCALE);

    rerender({ targets: [] });

    expect(removeFeatureState).toHaveBeenCalledWith(
      POINT,
      HIGHLIGHT_SCALE_STATE,
    );
    expect(pendingFrames).toHaveLength(0);
  });

  it("source の無いスタイルでは、feature-state を設定せずに止まる", () => {
    getSource.mockReturnValue(undefined);
    renderHighlight([POINT]);
    runFramesAt(100);

    expect(setFeatureState).not.toHaveBeenCalled();
    expect(pendingFrames).toHaveLength(0);
  });
});
