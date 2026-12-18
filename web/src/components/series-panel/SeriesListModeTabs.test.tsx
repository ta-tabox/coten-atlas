/**
 * 検証するのは、どちらのタブを選んでいるかの表示と、押したタブが `onCrossThemeOpenChange` へ何を渡すかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SeriesListModeTabs from "@/components/series-panel/SeriesListModeTabs";

describe("SeriesListModeTabs", () => {
  it("各タブに件数を添え、選んでいるタブだけを押した状態にする", () => {
    render(
      <SeriesListModeTabs
        isCrossThemeOpen={false}
        seriesOnMapCount={16}
        crossThemeCount={13}
        onCrossThemeOpenChange={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /地図のシリーズ\s*16/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /横断テーマ\s*13/ }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("選んでいないタブを押すと、そのタブが横断テーマかを渡して onCrossThemeOpenChange を呼ぶ", () => {
    const onCrossThemeOpenChange = vi.fn();

    render(
      <SeriesListModeTabs
        isCrossThemeOpen={true}
        seriesOnMapCount={16}
        crossThemeCount={13}
        onCrossThemeOpenChange={onCrossThemeOpenChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /地図のシリーズ/ }));

    expect(onCrossThemeOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("選んでいるタブを押しても onCrossThemeOpenChange を呼ばない", () => {
    const onCrossThemeOpenChange = vi.fn();

    render(
      <SeriesListModeTabs
        isCrossThemeOpen={true}
        seriesOnMapCount={16}
        crossThemeCount={13}
        onCrossThemeOpenChange={onCrossThemeOpenChange}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /横断テーマ/ }));

    expect(onCrossThemeOpenChange).not.toHaveBeenCalled();
  });
});
