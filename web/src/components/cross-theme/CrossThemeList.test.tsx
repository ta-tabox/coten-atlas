/**
 * 検証するのは、props のシリーズと選択から何が表示され、押下が何を返すかである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CrossThemeList from "@/components/cross-theme/CrossThemeList";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

const OKANE: Series = {
  id: "okane-no-rekishi",
  title: "お金の歴史",
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "地域なし",
  season: 12,
  links: {},
  tags: ["経済", "概念史"],
};

const TENNO: Series = { ...OKANE, id: "tenno", title: "天皇", season: 30 };

describe("CrossThemeList", () => {
  it("見出しに件数を添え、シリーズを渡された順に並べる", () => {
    render(
      <CrossThemeList
        seriesList={[TENNO, OKANE]}
        selectedSeriesId={null}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("heading", { name: /横断テーマ\s*2件/ }),
    ).toBeVisible();
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["天皇", "お金の歴史"]);
  });

  it("行を押すと、そのシリーズの id を渡して onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(
      <CrossThemeList
        seriesList={[TENNO, OKANE]}
        selectedSeriesId={null}
        onSelect={onSelect}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /お金の歴史/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("okane-no-rekishi");
  });

  it("選択中のシリーズの行に aria-current を付ける", () => {
    render(
      <CrossThemeList
        seriesList={[TENNO, OKANE]}
        selectedSeriesId="tenno"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /天皇/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("「地図に戻る」を押すと onClose を呼ぶ", () => {
    const onClose = vi.fn();

    render(
      <CrossThemeList
        seriesList={[OKANE]}
        selectedSeriesId={null}
        onSelect={vi.fn()}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "地図に戻る" }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});
