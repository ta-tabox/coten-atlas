/**
 * デスクトップの幅の era スライダーの見出しに置く「選択を解除」のボタンの部品（`EraSliderDeselectButton`）の単体テストを置く。
 * 押すと `onDeselect` を呼ぶことと、`onDeselect` が押下を受けたかで押した位置から波を出すかが決まることを検証する。
 *
 * 選択を解除するのを波が見える間だけ待たせることは `MapCanvas.test.tsx` が検証するので、ここには書かない。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EraSliderDeselectButton from "@/components/era-slider/EraSliderDeselectButton";

afterEach(cleanup);

describe("EraSliderDeselectButton", () => {
  it("「選択を解除」を押すと onDeselect を呼び、押下を受けたら波を出す", () => {
    const onDeselect = vi.fn(() => true);
    const { container } = render(
      <EraSliderDeselectButton onDeselect={onDeselect} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(onDeselect).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("onDeselect が押下を受けなければ、波を出さない", () => {
    const { container } = render(
      <EraSliderDeselectButton onDeselect={() => false} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });
});
