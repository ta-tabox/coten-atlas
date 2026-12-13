/**
 * 検証するのは、押下が `onDeselect` へ渡ることと、押下を受けたかで波を出すかが決まることである。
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
