/**
 * 検証するのは、どちらのボタンを選んでいるかの表示と、押したボタンが `onCrossThemeOpenChange` へ何を渡し、波を出すかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SeriesListModeToggle from "@/components/series-panel/SeriesListModeToggle";

/** 横断テーマを選んでいるか（`isCrossThemeOpen`）でトグルを描き、選び直しを受ける関数と描いた要素を返す。 */
function renderToggle(isCrossThemeOpen: boolean) {
  const onCrossThemeOpenChange = vi.fn();
  const { container } = render(
    <SeriesListModeToggle
      isCrossThemeOpen={isCrossThemeOpen}
      seriesOnMapCount={8}
      crossThemeCount={13}
      onCrossThemeOpenChange={onCrossThemeOpenChange}
    />,
  );

  return { onCrossThemeOpenChange, container };
}

describe("SeriesListModeToggle", () => {
  it("「地図」と「横断テーマ」に件数を添え、選んでいるボタンだけを押した状態にする", () => {
    renderToggle(false);

    expect(screen.getByRole("button", { name: /^地図\s*8$/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByRole("button", { name: /^横断テーマ\s*13$/ }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("選んでいないボタンを押すと、そのボタンが横断テーマかを渡して onCrossThemeOpenChange を呼び、波を出す", () => {
    const { onCrossThemeOpenChange, container } = renderToggle(false);

    fireEvent.click(screen.getByRole("button", { name: /横断テーマ/ }));

    expect(onCrossThemeOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("選んでいるボタンを押しても、onCrossThemeOpenChange を呼ばず、波も出さない", () => {
    const { onCrossThemeOpenChange, container } = renderToggle(true);

    fireEvent.click(screen.getByRole("button", { name: /横断テーマ/ }));

    expect(onCrossThemeOpenChange).not.toHaveBeenCalled();
    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });
});
