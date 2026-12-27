/**
 * 押した位置から波が広がるボタンの部品（`PressRippleButton`）の単体テストを置く。
 * 検証するのは、`onPress` の返り値で波を出すかが決まることと、`onPress` がボタンを動かしても押した位置から波を出すことと、波が出ている間だけ波が出ている状態を属性で示すことである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PressRippleButton from "@/components/press-ripple/PressRippleButton";

/** 押すと `isAccepted` を返すボタンを描いて押し、そのボタンを返す。 */
function renderAndPress(isAccepted: boolean): HTMLElement {
  render(
    <PressRippleButton onPress={() => isAccepted}>押す</PressRippleButton>,
  );
  const button = screen.getByRole("button");
  fireEvent.click(button);

  return button;
}

describe("PressRippleButton", () => {
  it("onPress が true を返すと波を出し、波が出ている状態を示す", () => {
    const button = renderAndPress(true);

    expect(button.querySelector("[data-press-ripple]")).not.toBeNull();
    expect(button).toHaveAttribute("data-rippling");
  });

  it("onPress が false を返すと波を出さず、波が出ている状態も示さない", () => {
    const button = renderAndPress(false);

    expect(button.querySelector("[data-press-ripple]")).toBeNull();
    expect(button).not.toHaveAttribute("data-rippling");
  });

  it("onPress がボタンを動かしても、動く前のボタンの中の押した位置から波を出す", () => {
    let left = 100;
    render(
      <PressRippleButton
        onPress={() => {
          left = 0;

          return true;
        }}
      >
        押す
      </PressRippleButton>,
    );
    const button = screen.getByRole("button");
    button.getBoundingClientRect = () => new DOMRect(left, 0, 80, 40);

    fireEvent.click(button, { detail: 1, clientX: 110, clientY: 5 });

    expect(button.querySelector("[data-press-ripple]")).toHaveStyle({
      left: "10px",
      top: "5px",
    });
  });

  it("波が広がり終えると波の要素を消し、波が出ている状態を終える", () => {
    const button = renderAndPress(true);
    const ripple = button.querySelector("[data-press-ripple]");

    fireEvent.animationEnd(ripple as Element);

    expect(button.querySelector("[data-press-ripple]")).toBeNull();
    expect(button).not.toHaveAttribute("data-rippling");
  });
});
