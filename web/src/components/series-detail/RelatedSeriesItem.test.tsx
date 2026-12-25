/**
 * 関連するシリーズ 1 行の部品（`RelatedSeriesItem`）の単体テストを置く。
 * 渡した 1 件の関連するシリーズから、名前・年代・共有したタグ・山形のどれを出すかと、押したときに `onSelect` へ渡す id を検証する。
 *
 * どのシリーズを関連とみなし、どの順に並べるかは `src/lib/map/related-series.test.ts` が検証するので、ここには書かない。
 * 見出しと行の並び、関連するシリーズが無いときに区画ごと出さないことは `SeriesDetailCard.test.tsx` が検証するので、ここには書かない。
 */

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import RelatedSeriesItem from "@/components/series-detail/RelatedSeriesItem";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

const OSMAN: Series = {
  id: "osman-teikoku",
  title: "オスマン帝国",
  anchor: "istanbul",
  timeRange: { start: 1299, end: 1922 },
  region: "西アジア",
  season: 30,
  links: {},
  tags: ["帝政", "遊牧"],
};

const OKANE: Series = {
  ...OSMAN,
  id: "okane-no-rekishi",
  title: "お金の歴史",
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "地域なし",
  tags: ["経済"],
};

describe("RelatedSeriesItem", () => {
  it("年を持つシリーズは、名前と整形した年代と、「#」を付けた共有したタグを出す", () => {
    const { container } = render(
      <RelatedSeriesItem
        related={{ series: OSMAN, sharedTags: ["帝政", "遊牧"] }}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText("オスマン帝国")).toBeVisible();
    expect(screen.getByText(/1299年〜1922年/)).toBeVisible();
    expect(container.querySelector("[data-shared-tags]")?.textContent).toBe(
      "共有するタグ #帝政 #遊牧",
    );
  });

  it("時期を持たないシリーズは、年代を出さずに共有したタグを出す", () => {
    const { container } = render(
      <RelatedSeriesItem
        related={{ series: OKANE, sharedTags: ["経済"] }}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByText(/\d+年/)).toBeNull();
    expect(container.querySelector("[data-shared-tags]")?.textContent).toBe(
      "共有するタグ #経済",
    );
  });

  it("押せると示す山形を出す", () => {
    const { container } = render(
      <RelatedSeriesItem
        related={{ series: OSMAN, sharedTags: ["帝政"] }}
        onSelect={vi.fn()}
      />,
    );

    expect(container.querySelectorAll("[data-series-chevron]")).toHaveLength(1);
  });

  it("マウスを載せるとシリーズの名前の全文が出るように、title 属性を付ける", () => {
    render(
      <RelatedSeriesItem
        related={{ series: OSMAN, sharedTags: ["帝政"] }}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole("button")).toHaveAttribute("title", "オスマン帝国");
  });

  it("押すと、シリーズの id を渡して onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(
      <RelatedSeriesItem
        related={{ series: OSMAN, sharedTags: ["帝政"] }}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /オスマン帝国/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("osman-teikoku");
  });
});
