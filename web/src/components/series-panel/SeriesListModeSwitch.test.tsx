/**
 * 検証するのは、件数の添え方と名前の長さと、押した側が横断テーマかを `onCrossThemeOpenChange` へ渡すことである。
 * 選んでいる側の表示と、選んでいる側を押したときの扱いは `Toggle` のテストが持つ。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SeriesListModeSwitch from "@/components/series-panel/SeriesListModeSwitch";

/** 地図の側を選んだ切り替えを描き、選び直しを受ける関数を返す。 */
function renderSwitch(isCompact: boolean) {
  const onCrossThemeOpenChange = vi.fn();
  render(
    <SeriesListModeSwitch
      isCrossThemeOpen={false}
      seriesOnMapCount={16}
      crossThemeCount={13}
      onCrossThemeOpenChange={onCrossThemeOpenChange}
      isCompact={isCompact}
    />,
  );

  return { onCrossThemeOpenChange };
}

describe("SeriesListModeSwitch", () => {
  it.each([
    { isCompact: false, name: /^地図のシリーズ\s*16$/ },
    { isCompact: true, name: /^地図\s*16$/ },
  ])(
    "isCompact が $isCompact なら、地図の側を $name の名前で出し、押した状態にする",
    ({ isCompact, name }) => {
      renderSwitch(isCompact);

      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(
        screen.getByRole("button", { name: /^横断テーマ\s*13$/ }),
      ).toHaveAttribute("aria-pressed", "false");
    },
  );

  it("横断テーマを押すと、true を渡して onCrossThemeOpenChange を呼ぶ", () => {
    const { onCrossThemeOpenChange } = renderSwitch(false);

    fireEvent.click(screen.getByRole("button", { name: /横断テーマ/ }));

    expect(onCrossThemeOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});
