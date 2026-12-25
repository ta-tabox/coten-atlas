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

/** `selectedId` のシリーズを選んだ年表に当たる帯・横棒・カード・行を、`selectedId` が null なら一覧に当たる行を描く。 */
function Fixture({ selectedId }: { selectedId: string | null }) {
  const { frameRef, onClickCapture } = usePanelBodyMotion(selectedId);

  return (
    <div ref={frameRef} onClickCapture={onClickCapture}>
      {selectedId === null ? (
        <div key="list" data-testid="list">
          <div data-reorder-key="next">次のシリーズ</div>
        </div>
      ) : (
        <div key="timeline" data-testid="timeline">
          <div data-testid="era" />
          <div data-testid="bar" data-selected-bar />
          <div data-testid="card" data-selected-card>
            <button type="button" data-testid="deselect">
              <span data-testid="title" data-appear-on-select />
              <span data-testid="mark" data-deselect-mark />
            </button>
          </div>
          <div data-testid="rows" data-appear-on-select>
            <div data-reorder-key="next">次のシリーズ</div>
          </div>
        </div>
      )}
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
  /** 押した行の位置から滑り始める、カードと横棒の動きと、題名を消さずに × だけを後から現す動き。 */
  const transform = `translate(0px, ${ROW_TOP_PX - CARD_TOP_PX}px)`;
  const slid = [
    { name: "card", from: expect.objectContaining({ transform }) },
    { name: "bar", from: { transform } },
    { name: "deselect", from: { pointerEvents: "none" } },
    { name: "mark", from: FADED },
  ];

  it("年表の行を押すと、カードを行の位置から滑らせ、行だけを薄い色から現し、era の帯は動かさない", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    expect(animated).toEqual([...slid, { name: "rows", from: FADED }]);
  });

  it("一覧の行を押すと、カードを行の位置から滑らせ、ほかの要素をすべて薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId={null} />);

    fireEvent.click(screen.getByText("次のシリーズ"));
    rerender(<Fixture selectedId="next" />);

    expect(animated).toEqual([
      ...slid,
      { name: "era", from: FADED },
      { name: "rows", from: FADED },
    ]);
  });

  it("年表の行を押さずに選択が移ると、カードを滑らせず、題と行を薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    rerender(<Fixture selectedId="next" />);

    expect(animated).toEqual([
      { name: "title", from: FADED },
      { name: "rows", from: FADED },
    ]);
  });

  it("選択を外すと、一覧の全体を薄い色から現す", () => {
    const { rerender } = render(<Fixture selectedId="first" />);

    rerender(<Fixture selectedId={null} />);

    expect(animated).toEqual([{ name: "list", from: FADED }]);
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
