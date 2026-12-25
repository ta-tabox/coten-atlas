/**
 * `mapRef` に `getLayer` と `setPaintProperty` だけを持つ偽の地図を渡し、フックが paint へ設定した値を見る。
 * `requestAnimationFrame` は呼ばれたフレームの関数を溜めるだけの偽物に差し替え、テストが時刻を渡して 1 フレームずつ進める。
 */

import { renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePointMotion } from "@/components/map/motion/use-point-motion";
import type { SelectionChange } from "@/components/map/motion/use-selection-change";
import { pulseRingAt, tapScaleAt } from "@/lib/map/layers/point-motion";
import { withPresenceScale } from "@/lib/map/layers/point-presence";
import { SELECTED_SERIES_RING_LAYER } from "@/lib/map/layers/selected-series-ring";
import { SELECTED_ABOVE_CLUSTER_LAYER_IDS } from "@/lib/map/layers/series-circle";
import { SERIES_CIRCLE_LAYER } from "@/lib/map/layers/shared";

const setPaintProperty = vi.fn();
const fakeMap = { getLayer: () => ({}), setPaintProperty };

const mapRef = { current: { getMap: () => fakeMap } as unknown as MapRef };

/** `selectedSeriesId` を選び、直前に `previousSeriesId` を選んでいた選択の変化を、連番 `id` で作る。 */
function getChange(
  id: number,
  selectedSeriesId: string | null,
  previousSeriesId: string | null = null,
): SelectionChange {
  return {
    id,
    selectedSeriesId,
    previousSeriesId,
    selectedAnchorCoordinates: null,
    pressedLongitude: null,
  };
}

/** `change` を渡してフックを描画し、`rerender` で次の選択の変化を渡せるようにする。 */
function renderMotion(change: SelectionChange | null) {
  return renderHook((props) => usePointMotion({ mapRef, change: props }), {
    initialProps: change,
  });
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

/** `setPaintProperty` へ、`layerId` のレイヤの `property` として最後に渡した値を返す。 */
function getLastPaint(layerId: string, property: string): unknown {
  const calls = setPaintProperty.mock.calls.filter(
    ([id, name]) => id === layerId && name === property,
  );

  return calls.at(-1)?.[2];
}

beforeEach(() => {
  pendingFrames = [];
  setPaintProperty.mockClear();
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
});

describe("usePointMotion", () => {
  it("選択の変化を受けると、選んだシリーズの輪の半径と不透明度を経過時間に合わせて設定し続ける", () => {
    setReducedMotion(false);

    const { rerender } = renderMotion(null);

    rerender(getChange(1, "sparta"));
    runFramesAt(1000);
    runFramesAt(1500);

    const ringId = SELECTED_SERIES_RING_LAYER.id;

    expect(getLastPaint(ringId, "circle-radius")).toBe(pulseRingAt(500).radius);
    expect(getLastPaint(ringId, "circle-stroke-opacity")).toBe(
      pulseRingAt(500).opacity,
    );
    expect(pendingFrames.length).toBeGreaterThan(0);
  });

  it("選択の変化を受けると、選んだシリーズの芯の半径を、縮めてから大きくする動きの経過時間に合わせて設定する", () => {
    setReducedMotion(false);

    const { rerender } = renderMotion(null);

    rerender(getChange(1, "sparta"));
    runFramesAt(1000);
    runFramesAt(1100);

    const radius = getLastPaint(SERIES_CIRCLE_LAYER.id, "circle-radius");
    const coreRadius = Number(SERIES_CIRCLE_LAYER.paint?.["circle-radius"]);

    expect(radius).toEqual(
      withPresenceScale([
        "match",
        ["get", "seriesId"],
        "sparta",
        coreRadius * tapScaleAt(100),
        coreRadius,
      ]),
    );
  });

  it("選択の変化を受けると、クラスターの上へ重ね描きした選択中の芯にも、元の芯と同じ半径を設定する", () => {
    setReducedMotion(false);

    const { rerender } = renderMotion(null);

    rerender(getChange(1, "sparta"));
    runFramesAt(1000);
    runFramesAt(1100);

    expect(
      getLastPaint(SELECTED_ABOVE_CLUSTER_LAYER_IDS.core, "circle-radius"),
    ).toEqual(getLastPaint(SERIES_CIRCLE_LAYER.id, "circle-radius"));
  });

  it("選択を外した変化を受けると輪の動きを止め、輪の半径と不透明度をレイヤの定義の値へ戻す", () => {
    setReducedMotion(false);

    const { rerender } = renderMotion(getChange(1, "sparta"));

    runFramesAt(1000);
    rerender(getChange(2, null, "sparta"));

    const ringId = SELECTED_SERIES_RING_LAYER.id;
    const paint = SELECTED_SERIES_RING_LAYER.paint;

    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(getLastPaint(ringId, "circle-radius")).toBe(
      paint?.["circle-radius"],
    );
    expect(getLastPaint(ringId, "circle-stroke-opacity")).toBe(
      paint?.["circle-stroke-opacity"],
    );
  });

  it("prefers-reduced-motion が有効なら、選択の変化を受けても芯と輪の動きを始めず、paint を設定しない", () => {
    setReducedMotion(true);

    const { rerender } = renderMotion(null);

    rerender(getChange(1, "sparta"));

    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(setPaintProperty).not.toHaveBeenCalled();
  });
});
