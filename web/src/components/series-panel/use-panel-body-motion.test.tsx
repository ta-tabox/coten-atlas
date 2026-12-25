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

/**
 * `selectedId` のシリーズを選んだ年表に当たる、目盛り・カード・横棒・行を描く。
 * `hasBar` が false なら、行を一覧の行と同じく横棒の無いものにする。
 */
function Fixture({
  selectedId,
  hasBar = true,
}: {
  selectedId: string;
  hasBar?: boolean;
}) {
  const { frameRef, onClickCapture } = usePanelBodyMotion(selectedId);

  return (
    <div ref={frameRef} onClickCapture={onClickCapture}>
      <div key={selectedId} data-testid="body">
        <div data-testid="era" />
        <div data-testid="years" data-timeline-years />
        <div data-testid="plot">
          <div data-testid="bar" data-selected-bar />
          <div data-testid="card" data-selected-card>
            <button type="button" data-testid="deselect">
              ×
            </button>
          </div>
          <div data-testid="row" data-reorder-key="next">
            次のシリーズ
            {hasBar && <span data-timeline-bar />}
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
      // 行の横棒は、行の左から 20%、右から 30% を空けた位置に置く。
      if (this.matches("[data-timeline-bar]")) {
        return new DOMRect(20, ROW_TOP_PX, 50, 4);
      }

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
  it("押した行のシリーズを選ぶと、カードを行の位置から滑らせ、横棒と目盛りを行の横棒の範囲から広げ、ほかの要素を薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    const transform = `translate(0px, ${ROW_TOP_PX - CARD_TOP_PX}px)`;
    const clipPath = "inset(0 30% 0 20%)";

    expect(animated).toEqual([
      { name: "card", from: expect.objectContaining({ transform }) },
      { name: "bar", from: { transform, clipPath } },
      { name: "years", from: { clipPath } },
      { name: "deselect", from: { ...FADED, visibility: "hidden" } },
      { name: "era", from: FADED },
      { name: "row", from: FADED },
    ]);
  });

  it("横棒の無い一覧の行を押すと、横棒と目盛りを中央から広げる", () => {
    const { rerender } = render(<Fixture selectedId="first" hasBar={false} />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    expect(animated).toContainEqual({
      name: "years",
      from: { clipPath: "inset(0 50% 0 50%)" },
    });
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
