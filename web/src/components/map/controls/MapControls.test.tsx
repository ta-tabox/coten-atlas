/**
 * MapLibre は jsdom で描画できないので、`useMap` が返す地図を、ズームと向きをテストが決める偽物に差し替える。
 * 見るのは、地図の状態に応じたボタンの出し方と、押したときに地図へ渡す値で、地図が実際に動くことは `tests/e2e/map-controls.spec.ts` が見る。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MapControls from "@/components/map/controls/MapControls";

/** 偽物の地図が返す、ズームと方位と傾き。 */
const camera = vi.hoisted(() => ({ zoom: 3, bearing: 0, pitch: 0 }));

/** `useMap` が返す偽物の地図で、`listeners` に `move` の購読を持つ。 */
const map = vi.hoisted(() => {
  const listeners = new Set<() => void>();

  return {
    listeners,
    on: (_type: string, listener: () => void) => listeners.add(listener),
    off: (_type: string, listener: () => void) => listeners.delete(listener),
    getZoom: () => camera.zoom,
    getMinZoom: () => 0,
    getMaxZoom: () => 10,
    getBearing: () => camera.bearing,
    getPitch: () => camera.pitch,
    getContainer: () => ({ clientHeight: 512 }),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetNorthPitch: vi.fn(),
  };
});

vi.mock("react-map-gl/maplibre", () => ({ useMap: () => ({ current: map }) }));

/** 地図のズームと向きを `next` に変え、動いたことを知らせる。 */
function moveCamera(next: Partial<typeof camera>): void {
  Object.assign(camera, next);
  act(() => {
    for (const listener of map.listeners) {
      listener();
    }
  });
}

/** 北を上に戻すボタンを見せているかを、`data-open` から読んで返す。 */
function isNorthOpen(): boolean {
  const button = screen.getByRole("button", { name: "北を上に戻す" });

  return button.closest("[data-open]")?.getAttribute("data-open") === "true";
}

describe("MapControls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(camera, { zoom: 3, bearing: 0, pitch: 0 });
  });

  it("ズームが上限に届くと拡大だけを、下限に届くと縮小だけを押せなくする", () => {
    render(<MapControls />);

    const zoomIn = screen.getByRole("button", { name: "拡大" });
    const zoomOut = screen.getByRole("button", { name: "縮小" });

    expect(zoomIn).toBeEnabled();
    expect(zoomOut).toBeEnabled();

    moveCamera({ zoom: 10 });
    expect(zoomIn).toBeDisabled();
    expect(zoomOut).toBeEnabled();

    moveCamera({ zoom: 0 });
    expect(zoomIn).toBeEnabled();
    expect(zoomOut).toBeDisabled();
  });

  it("地図が回っているか傾いている間だけ、北を上に戻すボタンを見せる", () => {
    render(<MapControls />);
    expect(isNorthOpen()).toBe(false);

    moveCamera({ bearing: 30 });
    expect(isNorthOpen()).toBe(true);

    moveCamera({ bearing: 0, pitch: 20 });
    expect(isNorthOpen()).toBe(true);

    moveCamera({ pitch: 0 });
    expect(isNorthOpen()).toBe(false);
  });

  it.each([
    { name: "拡大", method: map.zoomIn },
    { name: "縮小", method: map.zoomOut },
    { name: "北を上に戻す", method: map.resetNorthPitch },
  ])(
    "$name を押すと、押下のイベントを添えて地図を動かす",
    ({ name, method }) => {
      render(<MapControls />);
      moveCamera({ bearing: 30 });
      fireEvent.click(screen.getByRole("button", { name }));

      expect(method).toHaveBeenCalledExactlyOnceWith(
        { duration: 300 },
        { originalEvent: expect.any(MouseEvent) },
      );
    },
  );
});
