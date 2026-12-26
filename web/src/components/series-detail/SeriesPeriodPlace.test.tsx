/**
 * 年代と地名の行（`SeriesPeriodPlace`）が、シリーズの注釈と補足の欄から何を出すかの単体テストを置く。
 * シリーズを替えたときに注釈が閉じることは、`key` を渡す側のテストが見る。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SeriesPeriodPlace from "@/components/series-detail/SeriesPeriodPlace";
import type { Series } from "@/lib/schema/series";

const NOTE = "老子の生年は伝承の一つです。";

const ROSHI_SOSHI: Series = {
  id: "roshi-soshi",
  title: "老子・荘子",
  anchor: "ku",
  anchorNote: "伝承の生地",
  timeRange: { start: -571, end: -286 },
  timeRangeNote: NOTE,
  region: "中国",
  season: 55,
  links: {},
  tags: ["人物", "思想"],
};

/** `ROSHI_SOSHI` の欄を `overrides` で差し替えたシリーズの行を描く。 */
function renderPeriodPlace(overrides: Partial<Series> = {}): void {
  render(
    <SeriesPeriodPlace
      series={{ ...ROSHI_SOSHI, ...overrides }}
      placeName="苦県"
    />,
  );
}

describe("SeriesPeriodPlace", () => {
  it("注釈を持つシリーズでは、押す前は「諸説あり」だけを見せ、押すと注釈の文を開き、もう一度押すと閉じる", () => {
    renderPeriodPlace();

    const button = screen.getByRole("button", { name: "諸説あり" });

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(NOTE)).not.toBeVisible();

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(NOTE)).toBeVisible();

    fireEvent.click(button);

    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(NOTE)).not.toBeVisible();
  });

  it("注釈を持たないシリーズには「諸説あり」を出さない", () => {
    renderPeriodPlace({ timeRangeNote: undefined });

    expect(screen.getByText("前571年〜前286年")).toBeVisible();
    expect(screen.queryByRole("button", { name: "諸説あり" })).toBeNull();
  });

  it("補足を持つシリーズの地名は、補足を括弧で添える", () => {
    renderPeriodPlace();

    expect(screen.getByText("苦県（伝承の生地）")).toBeVisible();
  });

  it("補足を持たないシリーズの地名は、そのまま出す", () => {
    renderPeriodPlace({ anchorNote: undefined });

    expect(screen.getByText("苦県")).toBeVisible();
  });

  it("始まりだけに「頃」を付けるシリーズの年代を「1162年頃〜1227年」と出す", () => {
    renderPeriodPlace({
      timeRange: { start: 1162, end: 1227 },
      approximateYears: ["start"],
    });

    expect(screen.getByText("1162年頃〜1227年")).toBeVisible();
  });
});
