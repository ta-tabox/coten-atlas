/**
 * MapLibre は jsdom で描画できないので、`useMap` が返す地図を、ズームをテストが決める偽物に差し替える。
 * 見るのは、地図の状態に応じたボタンの出し方と、押したときに地図へ渡す値で、地図が実際に動くことは `tests/e2e/map/map-controls.spec.ts` が見る。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MapZoomControls from "@/components/map/controls/MapZoomControls";

/** 偽物の地図が返すズーム。 */
const camera = vi.hoisted(() => ({ zoom: 3 }));

/** `useMap` が返す偽物の地図で、`listeners` に `move` の購読を持ち、`unproject` は画面の位置をそのまま返す。 */
const map = vi.hoisted(() => {
  const listeners = new Set<() => void>();

  return {
    listeners,
    on: (_type: string, listener: () => void) => listeners.add(listener),
    off: (_type: string, listener: () => void) => listeners.delete(listener),
    getZoom: () => camera.zoom,
    getMinZoom: () => 0,
    getMaxZoom: () => 10,
    getContainer: () => ({ clientWidth: 1000, clientHeight: 512 }),
    unproject: (point: [number, number]) => point,
    easeTo: vi.fn(),
  };
});

vi.mock("react-map-gl/maplibre", () => ({ useMap: () => ({ current: map }) }));

/** 左に 400px、右に 200px のパネルを開いているときの、視野の余白。 */
const VIEW_PADDING = { top: 0, left: 400, right: 200, bottom: 0 };

/** 地図のズームを `zoom` に変え、動いたことを知らせる。 */
function moveCamera(zoom: number): void {
  camera.zoom = zoom;
  act(() => {
    for (const listener of map.listeners) {
      listener();
    }
  });
}

describe("MapZoomControls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    camera.zoom = 3;
  });

  it("ズームが上限に届くと拡大だけを、下限に届くと縮小だけを押せなくする", () => {
    render(<MapZoomControls viewPadding={VIEW_PADDING} />);

    const zoomIn = screen.getByRole("button", { name: "拡大" });
    const zoomOut = screen.getByRole("button", { name: "縮小" });

    expect(zoomIn).toBeEnabled();
    expect(zoomOut).toBeEnabled();

    moveCamera(10);
    expect(zoomIn).toBeDisabled();
    expect(zoomOut).toBeEnabled();

    moveCamera(0);
    expect(zoomIn).toBeEnabled();
    expect(zoomOut).toBeDisabled();
  });

  it.each([
    { name: "拡大", zoom: 4 },
    { name: "縮小", zoom: 2 },
  ])(
    "$name を押すと、パネルに隠れない領域の中央を焦点に、押下のイベントを添えて 1 段動かす",
    ({ name, zoom }) => {
      render(<MapZoomControls viewPadding={VIEW_PADDING} />);
      fireEvent.click(screen.getByRole("button", { name }));

      expect(map.easeTo).toHaveBeenCalledExactlyOnceWith(
        { zoom, around: [600, 256], duration: 300 },
        { originalEvent: expect.any(MouseEvent) },
      );
    },
  );
});
