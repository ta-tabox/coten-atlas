/**
 * 検証するのは、候補の一覧の行と一覧パネルの行が、同じ山形の部品を使うことである。
 */

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SeriesCandidateRow from "@/components/series-candidates/SeriesCandidateRow";
import SeriesPanelItem from "@/components/series-panel/SeriesPanelItem";
import type { Series } from "@/lib/schema/series";

vi.mock("@/components/series-row/RowChevron", () => ({
  default: () => <span data-shared-chevron />,
}));

const SPARTA: Series = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団"],
};

describe("RowChevron", () => {
  it("候補の一覧の行と一覧パネルの行は、同じ山形の部品を描く", () => {
    const candidate = render(
      <SeriesCandidateRow series={SPARTA} onPress={vi.fn()} />,
    );
    const panel = render(
      <SeriesPanelItem series={SPARTA} isSelected={false} onSelect={vi.fn()} />,
    );

    expect(
      candidate.container.querySelector("[data-shared-chevron]"),
    ).not.toBeNull();
    expect(
      panel.container.querySelector("[data-shared-chevron]"),
    ).not.toBeNull();
  });
});
