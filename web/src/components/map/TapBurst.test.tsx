/**
 * `useMap` が返す地図を、`project`・`on`・`off` だけを持つ偽の地図に差し替え、粒の置き場所と数を見る。
 * 偽の地図の `project` は経度と緯度をそのまま画面の位置（px）にする。
 */

import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TapBurst from "@/components/map/TapBurst";

/** 偽の地図に登録された `move` の関数。 */
let moveListeners: (() => void)[] = [];
let projectOffset = 0;

const fakeMap = {
  project: ([x, y]: [number, number]) => ({
    x: x + projectOffset,
    y: y + projectOffset,
  }),
  on: (_: string, listener: () => void) => {
    moveListeners.push(listener);
  },
  off: (_: string, listener: () => void) => {
    moveListeners = moveListeners.filter((added) => added !== listener);
  },
};

vi.mock("react-map-gl/maplibre", () => ({
  useMap: () => ({ current: fakeMap }),
}));

beforeEach(() => {
  moveListeners = [];
  projectOffset = 0;
});

describe("TapBurst", () => {
  it("押した点の画面上の位置に、15 個の粒を置く", () => {
    const { container } = render(
      <TapBurst burst={{ id: 1, coordinates: [120, 80] }} onEnd={() => {}} />,
    );

    const root = container.querySelector<HTMLElement>("[data-tap-burst]");

    expect(root?.style.left).toBe("120px");
    expect(root?.style.top).toBe("80px");
    expect(root?.children).toHaveLength(15);
  });

  it("粒を飛ばしていなければ、何も描かない", () => {
    const { container } = render(<TapBurst burst={null} onEnd={() => {}} />);

    expect(container.querySelector("[data-tap-burst]")).toBeNull();
  });

  it("地図が動くと、粒を点の新しい画面上の位置へ置き直す", () => {
    const { container } = render(
      <TapBurst burst={{ id: 1, coordinates: [120, 80] }} onEnd={() => {}} />,
    );

    projectOffset = 10;
    act(() => {
      moveListeners.forEach((listener) => {
        listener();
      });
    });

    const root = container.querySelector<HTMLElement>("[data-tap-burst]");

    expect(root?.style.left).toBe("130px");
    expect(root?.style.top).toBe("90px");
  });

  it("最も長く飛ぶ粒が消える 900ms が過ぎると onEnd を呼び、その前には呼ばない", () => {
    vi.useFakeTimers();

    const onEnd = vi.fn();

    render(<TapBurst burst={{ id: 1, coordinates: [0, 0] }} onEnd={onEnd} />);

    vi.advanceTimersByTime(899);
    expect(onEnd).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledOnce();

    vi.useRealTimers();
  });
});
