/**
 * 検証するのは、押すと選択が移る行が同じ波の部品を使うことと、動きを減らす設定で波を出さないことである。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import SeriesCandidateRow from "@/components/series-candidates/SeriesCandidateRow";
import RelatedSeriesItem from "@/components/series-detail/RelatedSeriesItem";
import SeriesPanelItem from "@/components/series-panel/SeriesPanelItem";
import type { Series } from "@/lib/schema/series";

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

/** 押すと選択が移る 3 種の行を、どれも `SPARTA` で描く。 */
function renderRows(): void {
  render(
    <ul>
      <li>
        <SeriesCandidateRow series={SPARTA} onPress={() => true} />
      </li>
      <li>
        <SeriesPanelItem
          series={SPARTA}
          isSelected={false}
          onSelect={() => {}}
        />
      </li>
      <li>
        <RelatedSeriesItem
          related={{ series: SPARTA, sharedTags: ["集団"] }}
          onSelect={() => {}}
        />
      </li>
    </ul>,
  );
}

/** 描いた行のボタンを、すべて押す。 */
function pressAllRows(): void {
  for (const button of screen.getAllByRole("button")) {
    fireEvent.click(button);
  }
}

describe("押した行の波", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("候補の一覧の行・一覧パネルの行・関連の行は、押すとどれも波を出す", () => {
    renderRows();

    pressAllRows();

    for (const button of screen.getAllByRole("button")) {
      expect(button.querySelector("[data-press-ripple]")).not.toBeNull();
    }
  });

  it("動きを減らす設定では、どの行を押しても波を出さない", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    renderRows();

    pressAllRows();

    expect(document.querySelector("[data-press-ripple]")).toBeNull();
  });
});
