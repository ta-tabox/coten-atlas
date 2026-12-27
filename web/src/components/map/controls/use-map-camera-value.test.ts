import { act, renderHook } from "@testing-library/react";
import type { MapRef } from "react-map-gl/maplibre";
import { describe, expect, it } from "vitest";
import { useMapCameraValue } from "@/components/map/controls/use-map-camera-value";

/** ズームを `moveTo` で変えて `move` の購読へ知らせる偽の地図と、購読している関数の集合を返す。 */
function createFakeMap() {
  const listeners = new Set<() => void>();
  let zoom = 3;
  const map = {
    on: (_type: string, listener: () => void) => listeners.add(listener),
    off: (_type: string, listener: () => void) => listeners.delete(listener),
    getZoom: () => zoom,
  } as unknown as MapRef;

  function moveTo(nextZoom: number): void {
    zoom = nextZoom;
    act(() => {
      for (const listener of listeners) {
        listener();
      }
    });
  }

  return { map, listeners, moveTo };
}

/** 地図のズームを読む。 */
function readZoom(map: MapRef): number {
  return map.getZoom();
}

describe("useMapCameraValue", () => {
  it("地図が無い間は初期値を返し、地図を渡すと地図から読んだ値を返す", () => {
    const { map } = createFakeMap();
    const { result, rerender } = renderHook(
      (current: MapRef | null) => useMapCameraValue(current, readZoom, 0),
      { initialProps: null as MapRef | null },
    );

    expect(result.current).toBe(0);

    rerender(map);

    expect(result.current).toBe(3);
  });

  it("地図が動くと、読み直した値を返す", () => {
    const { map, moveTo } = createFakeMap();
    const { result } = renderHook(() => useMapCameraValue(map, readZoom, 0));

    moveTo(5);

    expect(result.current).toBe(5);
  });

  it("アンマウントすると、地図の動きの購読をやめる", () => {
    const { map, listeners } = createFakeMap();
    const { unmount } = renderHook(() => useMapCameraValue(map, readZoom, 0));

    expect(listeners.size).toBe(1);

    unmount();

    expect(listeners.size).toBe(0);
  });
});
