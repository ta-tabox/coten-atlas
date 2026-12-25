/**
 * ツールチップの部品（`Tooltip`）の単体テストを置く。
 * マウス・タッチ・押下・Esc のどれで、いつツールチップが出て消えるかと、隣の要素へ移ったときに待たないことを検証する。
 *
 * jsdom は `showPopover` とレイアウトを持たないので、置く位置と、枠に切り取られないことと、キーボードのフォーカスで出ることは `tests/e2e/tooltip.spec.ts` が検証する。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Tooltip from "@/components/tooltip/Tooltip";
import {
  resetTooltipDelay,
  TOOLTIP_SHOW_DELAY_MS,
  TOOLTIP_SKIP_WINDOW_MS,
} from "@/components/tooltip/use-tooltip-delay";

/** ツールチップを付けたボタンを 2 つ並べて描き、並び順に返す。 */
function renderButtons(): HTMLElement[] {
  render(
    <>
      <Tooltip text="左の説明">
        <button type="button">左</button>
      </Tooltip>
      <Tooltip text="右の説明">
        <button type="button">右</button>
      </Tooltip>
    </>,
  );

  return screen.getAllByRole("button");
}

/** 時間を `ms` ミリ秒進める。 */
function wait(ms: number): void {
  act(() => vi.advanceTimersByTime(ms));
}

describe("Tooltip", () => {
  beforeEach(() => {
    resetTooltipDelay();
    vi.useFakeTimers();
    HTMLElement.prototype.showPopover = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
  });

  it("マウスを載せると、待ちが明けてから出て、離すとすぐに消える", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS - 1);
    expect(screen.queryByText("左の説明")).toBeNull();

    wait(1);
    expect(screen.getByText("左の説明")).toBeInTheDocument();

    fireEvent.pointerLeave(left);
    expect(screen.queryByText("左の説明")).toBeNull();
  });

  it("待ちが明ける前にマウスを離すと出ない", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS / 2);
    fireEvent.pointerLeave(left);
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(screen.queryByText("左の説明")).toBeNull();
  });

  it("消えてから待たずに出せる時間の内に別の要素へ載せると、待たずに出る", () => {
    const [left, right] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS);
    fireEvent.pointerLeave(left);
    wait(TOOLTIP_SKIP_WINDOW_MS - 1);
    fireEvent.pointerEnter(right, { pointerType: "mouse" });

    expect(screen.getByText("右の説明")).toBeInTheDocument();
  });

  it("消えてから待たずに出せる時間を過ぎて別の要素へ載せると、また待ってから出る", () => {
    const [left, right] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS);
    fireEvent.pointerLeave(left);
    wait(TOOLTIP_SKIP_WINDOW_MS);
    fireEvent.pointerEnter(right, { pointerType: "mouse" });

    expect(screen.queryByText("右の説明")).toBeNull();

    wait(TOOLTIP_SHOW_DELAY_MS);
    expect(screen.getByText("右の説明")).toBeInTheDocument();
  });

  it("タッチで載せると、待ちの時間が過ぎても出ない", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "touch" });
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(screen.queryByText("左の説明")).toBeNull();
  });

  it("出ている間に要素を押すと消える", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS);
    fireEvent.pointerDown(left);

    expect(screen.queryByText("左の説明")).toBeNull();
  });

  it("出ている間に Esc を押すと消える", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    wait(TOOLTIP_SHOW_DELAY_MS);
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText("左の説明")).toBeNull();
  });

  it("待ちの途中にキーボードのフォーカスで出たツールチップを Esc で消すと、待ちが明けても出ない", () => {
    const [left] = renderButtons();

    fireEvent.pointerEnter(left, { pointerType: "mouse" });
    vi.spyOn(left, "matches").mockReturnValue(true);
    fireEvent.focus(left);
    expect(screen.getByText("左の説明")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    wait(TOOLTIP_SHOW_DELAY_MS);

    expect(screen.queryByText("左の説明")).toBeNull();
  });
});
