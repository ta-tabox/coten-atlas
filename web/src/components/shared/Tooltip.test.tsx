/**
 * ツールチップの部品（`Tooltip`）の単体テストを置く。
 * マウス・タッチ・押下・Esc のどれで、いつツールチップが出て消えるかを検証する。
 *
 * jsdom は `showPopover` とレイアウトを持たないので、置く位置と、枠に切り取られないことと、キーボードのフォーカスで出ることは `tests/e2e/tooltip.spec.ts` が検証する。
 */

import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Tooltip from "@/components/shared/Tooltip";

/** ツールチップを付けたボタンを描いて返す。 */
function renderButton(): HTMLElement {
  render(
    <Tooltip text="全文">
      <button type="button">ボタン</button>
    </Tooltip>,
  );

  return screen.getByRole("button");
}

/** `pointerType` の種類のポインタを `target` に載せ、`ms` ミリ秒進める。 */
function hover(target: HTMLElement, pointerType: string, ms: number): void {
  fireEvent.pointerEnter(target, { pointerType });
  act(() => vi.advanceTimersByTime(ms));
}

describe("Tooltip", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    HTMLElement.prototype.showPopover = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLElement.prototype, "showPopover");
  });

  it("マウスを載せて 100ms 経つと出て、離すと消える", () => {
    const button = renderButton();

    hover(button, "mouse", 99);
    expect(screen.queryByText("全文")).toBeNull();

    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText("全文")).toBeInTheDocument();

    fireEvent.pointerLeave(button);
    expect(screen.queryByText("全文")).toBeNull();
  });

  it("100ms 経つ前にマウスを離すと出ない", () => {
    const button = renderButton();

    hover(button, "mouse", 50);
    fireEvent.pointerLeave(button);
    act(() => vi.advanceTimersByTime(1000));

    expect(screen.queryByText("全文")).toBeNull();
  });

  it("タッチでは出ない", () => {
    hover(renderButton(), "touch", 1000);

    expect(screen.queryByText("全文")).toBeNull();
  });

  it("出ている間に要素を押すと消える", () => {
    const button = renderButton();

    hover(button, "mouse", 100);
    fireEvent.pointerDown(button);

    expect(screen.queryByText("全文")).toBeNull();
  });

  it("出ている間に Esc を押すと消える", () => {
    hover(renderButton(), "mouse", 100);
    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByText("全文")).toBeNull();
  });
});
