/**
 * 検証するのは、題名の表示と、× の押下が `onDeselect` へ渡ることと、押下を受けたかで波を出すかが決まることである。
 * 選択を外すのを待たせる時間は `MapCanvas.test.tsx` が検証する。
 */

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SelectedSeriesChip from "@/components/shared/SelectedSeriesChip";

afterEach(cleanup);

describe("SelectedSeriesChip", () => {
  it("題名を出し、全文を title 属性に残す", () => {
    render(
      <SelectedSeriesChip title="アメリカ開拓史" onDeselect={() => true} />,
    );

    expect(screen.getByTitle("アメリカ開拓史")).toHaveTextContent(
      "アメリカ開拓史",
    );
  });

  it("× を押すと onDeselect を呼び、押下を受けたら波を出す", () => {
    const onDeselect = vi.fn(() => true);
    const { container } = render(
      <SelectedSeriesChip title="アメリカ開拓史" onDeselect={onDeselect} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "アメリカ開拓史の選択を外す" }),
    );

    expect(onDeselect).toHaveBeenCalledTimes(1);
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("onDeselect が押下を受けなければ、波を出さない", () => {
    const { container } = render(
      <SelectedSeriesChip title="アメリカ開拓史" onDeselect={() => false} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "アメリカ開拓史の選択を外す" }),
    );

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });
});
