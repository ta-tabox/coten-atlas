/**
 * `useMap` が返す地図を、`project`・`on`・`off` だけを持つ偽の地図に差し替え、粒の置き場所・数・消える時機を見る。
 * 偽の地図の `project` は経度と緯度に `offset` を足した値を画面の位置（px）にするので、テストは `offset` で地図の移動を表せる。
 */

import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SelectionParticles from "@/components/map/motion/SelectionParticles";
import type { SelectionChange } from "@/components/map/motion/use-selection-change";

let offset = 0;
let centerLongitude = 0;
let moveListeners: (() => void)[] = [];

const fakeMap = {
  project: ([x, y]: [number, number]) => ({ x: x + offset, y: y + offset }),
  getCenter: () => ({ lng: centerLongitude }),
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

/** `selectedSeriesId` を選び、代表点が `selectedAnchorCoordinates` にある選択の変化を、連番 `id` で、地図の点を押さずに選んだものとして作る。 */
function getChange(
  id: number,
  selectedSeriesId: string | null,
  selectedAnchorCoordinates: [number, number] | null,
): SelectionChange {
  return {
    id,
    selectedSeriesId,
    previousSeriesId: null,
    selectedAnchorCoordinates,
    pressedLongitude: null,
  };
}

/** 描いた粒の根の要素を返し、描いていなければ null を返す。 */
function particlesRoot(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>("[data-selection-particles]");
}

beforeEach(() => {
  offset = 0;
  centerLongitude = 0;
  moveListeners = [];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("SelectionParticles", () => {
  it("地図の点を押して選んだときは、地図の中心でなく押した点に近い世界のコピーに粒を置く", () => {
    const change = {
      ...getChange(1, "perry", [139, 35]),
      pressedLongitude: -220,
    };

    const { container } = render(<SelectionParticles change={change} />);

    expect(particlesRoot(container)?.style.left).toBe("-221px");
  });

  it("地図の中心の経度が 360 度飛んだら、粒を置くコピーも同じだけずらす", () => {
    centerLongitude = -179;
    const change = {
      ...getChange(1, "perry", [139, 35]),
      pressedLongitude: -221,
    };
    const { container } = render(<SelectionParticles change={change} />);

    centerLongitude = 179;
    act(() => {
      moveListeners.forEach((listener) => {
        listener();
      });
    });

    expect(particlesRoot(container)?.style.left).toBe("139px");
  });

  it("地図の中心が隣の世界のコピーに近ければ、隣の世界のコピーの代表点の位置に粒を置く", () => {
    centerLongitude = -200;

    const { container } = render(
      <SelectionParticles change={getChange(1, "perry", [139, 35])} />,
    );

    expect(particlesRoot(container)?.style.left).toBe("-221px");
  });

  it("選んだシリーズの代表点の画面上の位置に、15 個の粒を置く", () => {
    const { container } = render(
      <SelectionParticles change={getChange(1, "sparta", [120, 80])} />,
    );

    const root = particlesRoot(container);

    expect(root?.style.left).toBe("120px");
    expect(root?.style.top).toBe("80px");
    expect(root?.children).toHaveLength(15);
  });

  it("選択が変わっていないとき・選択を外したとき・代表点の無いシリーズを選んだときは、何も描かない", () => {
    const { container, rerender } = render(
      <SelectionParticles change={null} />,
    );

    expect(particlesRoot(container)).toBeNull();

    rerender(<SelectionParticles change={getChange(1, null, null)} />);

    expect(particlesRoot(container)).toBeNull();

    rerender(<SelectionParticles change={getChange(2, "unlocated", null)} />);

    expect(particlesRoot(container)).toBeNull();
  });

  it("地図が動くと、粒を代表点の新しい画面上の位置へ置き直す", () => {
    const { container } = render(
      <SelectionParticles change={getChange(1, "sparta", [120, 80])} />,
    );

    offset = 10;
    act(() => {
      moveListeners.forEach((listener) => {
        listener();
      });
    });

    const root = particlesRoot(container);

    expect(root?.style.left).toBe("130px");
    expect(root?.style.top).toBe("90px");
  });

  it("最も長く飛ぶ粒が消える 1200ms が過ぎると粒を消し、その前には消さない", () => {
    vi.useFakeTimers();

    const { container } = render(
      <SelectionParticles change={getChange(1, "sparta", [0, 0])} />,
    );

    act(() => {
      vi.advanceTimersByTime(1199);
    });
    expect(particlesRoot(container)).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(particlesRoot(container)).toBeNull();
  });
});
