/**
 * 検証するのは、年表のカードが題名・年代・場所・タグを出すことである。
 */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import ContemporarySeriesItem from "@/components/contemporary-series/ContemporarySeriesItem";
import { REGION_NONE, type TimedSeries } from "@/lib/schema/series";

const SPARTA: TimedSeries = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -800, end: -192 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団", "戦争"],
};

/** `series` のカードを描き、そのボタンを返す。 */
function renderItem(series: TimedSeries) {
  render(
    <ContemporarySeriesItem
      series={series}
      placeName="ラコニア"
      frame={series.timeRange}
      onSelect={() => {}}
    />,
  );

  return screen.getByRole("button");
}

afterEach(cleanup);

describe("ContemporarySeriesItem", () => {
  it("題名と年代に加えて、地域・地名・タグを出す", () => {
    const card = renderItem(SPARTA);

    expect(card.textContent).toContain("スパルタ");
    expect(card.textContent).toContain("前800〜前192年");
    expect(card.querySelector("[data-series-place]")?.textContent).toBe(
      "ヨーロッパ·ラコニア",
    );
    expect(card.querySelector("[data-series-tags]")?.textContent).toBe(
      "#集団 #戦争",
    );
  });

  it("タグが 3 個以上なら、残りの数を出し、読み上げには残りのタグを含める", () => {
    const card = renderItem({
      ...SPARTA,
      tags: ["集団", "戦争", "政治", "教育"],
    });

    expect(card.querySelector("[data-hidden-tag-count]")?.textContent).toBe(
      "+2",
    );
    expect(card.querySelector("[data-series-tags]")?.textContent).toBe(
      "#集団 #戦争+2 政治 教育",
    );
  });

  it("地域を持たないシリーズは、地名だけを出す", () => {
    const card = renderItem({ ...SPARTA, region: REGION_NONE });

    expect(card.querySelector("[data-series-place]")?.textContent).toBe(
      "ラコニア",
    );
  });
});
