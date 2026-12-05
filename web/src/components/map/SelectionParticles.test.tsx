/**
 * 粒の置き場所と数と、粒が消える時間が過ぎたときの `onEnd` の呼び出しを見る。
 * 地図が動いたときの位置の取り直しは `@/components/map/use-selection-particles` のテストが見る。
 */

import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SelectionParticles from "@/components/map/SelectionParticles";

afterEach(() => {
  vi.useRealTimers();
});

describe("SelectionParticles", () => {
  it("点の画面上の位置に、15 個の粒を置く", () => {
    const { container } = render(
      <SelectionParticles
        origin={{ id: 1, anchor: { x: 120, y: 80 } }}
        onEnd={() => {}}
      />,
    );

    const root = container.querySelector<HTMLElement>(
      "[data-selection-particles]",
    );

    expect(root?.style.left).toBe("120px");
    expect(root?.style.top).toBe("80px");
    expect(root?.children).toHaveLength(15);
  });

  it("粒を飛ばしていなければ、何も描かない", () => {
    const { container } = render(
      <SelectionParticles origin={null} onEnd={() => {}} />,
    );

    expect(container.querySelector("[data-selection-particles]")).toBeNull();
  });

  it("最も長く飛ぶ粒が消える 900ms が過ぎると onEnd を呼び、その前には呼ばない", () => {
    vi.useFakeTimers();

    const onEnd = vi.fn();

    render(
      <SelectionParticles
        origin={{ id: 1, anchor: { x: 0, y: 0 } }}
        onEnd={onEnd}
      />,
    );

    vi.advanceTimersByTime(899);
    expect(onEnd).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledOnce();
  });
});
