/**
 * MapLibre は jsdom で描画できないので、`useMap` が返す地図を、回す操作の入り切りの呼び出しを記録する偽物に差し替える。
 */

import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MapNorthLock from "@/components/map/controls/MapNorthLock";

/** `getMap` が返す偽物の MapLibre の地図が持つ、操作のハンドラ。 */
const handlers = vi.hoisted(() => ({
  touchZoomRotate: { disableRotation: vi.fn(), enableRotation: vi.fn() },
  keyboard: { disableRotation: vi.fn(), enableRotation: vi.fn() },
}));

/**
 * `useMap` が返す偽物の地図で、方位が 30 度回っている。
 * 本物と同じく、操作のハンドラは `getMap` の先にだけ持つ。
 */
const map = vi.hoisted(() => ({
  getBearing: () => 30,
  easeTo: vi.fn(),
  getMap: () => handlers,
}));

vi.mock("react-map-gl/maplibre", () => ({ useMap: () => ({ current: map }) }));

describe("MapNorthLock", () => {
  beforeEach(() => vi.clearAllMocks());

  it("描くと、回っていた地図の北を上に戻し、タッチとキーボードで回せなくする", () => {
    render(<MapNorthLock />);

    expect(map.easeTo).toHaveBeenCalledExactlyOnceWith({
      bearing: 0,
      duration: 0,
    });
    expect(handlers.touchZoomRotate.disableRotation).toHaveBeenCalledOnce();
    expect(handlers.keyboard.disableRotation).toHaveBeenCalledOnce();
    expect(handlers.touchZoomRotate.enableRotation).not.toHaveBeenCalled();
  });

  it("描くのをやめると、タッチとキーボードでまた回せるようにする", () => {
    render(<MapNorthLock />).unmount();

    expect(handlers.touchZoomRotate.enableRotation).toHaveBeenCalledOnce();
    expect(handlers.keyboard.enableRotation).toHaveBeenCalledOnce();
  });
});
