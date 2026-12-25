/**
 * 検証するのは、中身が替わったときに、どの要素をどこから動かし、どの要素を薄い色から現すかである。
 * jsdom は要素の位置を測れず `animate` も持たないので、どちらも差し替える。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePanelBodyMotion } from "@/components/series-panel/use-panel-body-motion";

/** 行の上端の位置（px）。 */
const ROW_TOP_PX = 300;

/** 選択中のシリーズのカードの上端の位置（px）。 */
const CARD_TOP_PX = 100;

/** 薄い色から現れる要素の、最初のコマ。 */
const FADED = { opacity: 0, offset: 0 };

/** 動かした要素の名前と、最初のコマ。 */
let animated: { name: string | undefined; from: Keyframe }[] = [];

/** `selectedId` のシリーズを選んだ年表に当たる、カード・横棒・行を描く。 */
function Fixture({ selectedId }: { selectedId: string }) {
  const { frameRef, onClickCapture } = usePanelBodyMotion(selectedId);

  return (
    <div ref={frameRef} onClickCapture={onClickCapture}>
      <div key={selectedId} data-testid="body">
        <div data-testid="axis" />
        <div data-testid="plot">
          <div data-testid="bar" data-selected-bar />
          <div data-testid="card" data-selected-card />
          <div data-testid="row" data-reorder-key="next">
            次のシリーズ
          </div>
        </div>
      </div>
    </div>
  );
}

beforeEach(() => {
  animated = [];
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const y = this.matches("[data-reorder-key]") ? ROW_TOP_PX : CARD_TOP_PX;

      return new DOMRect(0, y, 100, 20);
    },
  );
  Element.prototype.animate = vi.fn(function (
    this: HTMLElement,
    keyframes: Keyframe[],
  ) {
    animated.push({ name: this.dataset.testid, from: keyframes[0] });

    return {} as Animation;
  }) as unknown as typeof Element.prototype.animate;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "animate");
});

describe("usePanelBodyMotion", () => {
  it("押した行のシリーズを選ぶと、カードと横棒を行の位置から滑らせ、ほかの要素だけを薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    const slid = { transform: `translate(0px, ${ROW_TOP_PX - CARD_TOP_PX}px)` };

    expect(animated).toEqual([
      { name: "card", from: expect.objectContaining(slid) },
      { name: "bar", from: slid },
      { name: "axis", from: FADED },
      { name: "row", from: FADED },
    ]);
  });

  it("行を押さずに選択が変わると、中身の全体を薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    rerender(<Fixture selectedId="next" />);

    expect(animated).toEqual([{ name: "body", from: FADED }]);
  });

  it("選択が変わらない描画では動かさない", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    rerender(<Fixture selectedId="first" />);

    expect(animated).toEqual([]);
  });

  it("動きを減らす設定の端末では動かさない", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));

    const { rerender } = render(<Fixture selectedId="first" />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    expect(animated).toEqual([]);
  });
});
