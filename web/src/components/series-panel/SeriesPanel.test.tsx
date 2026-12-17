/**
 * 検証するのは、props の区画とタグがパネルのどこに並ぶかと、パネル全体と区画ごとの開閉である。
 * 区画 1 つの表示は `SeriesPanelSection.test.tsx`、タグの絞り込みの表示は `SeriesPanelTagFilter.test.tsx`、シリーズ 1 件の表示は `SeriesPanelItem.test.tsx`、props に何を渡すかを決める配線は `MapCanvas.test.tsx` が検証する。
 */

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PRESS_WAIT_MS } from "@/components/motion/use-delayed-press";
import SeriesPanel from "@/components/series-panel/SeriesPanel";
import type { SeriesPanelSections } from "@/lib/map/series-panel";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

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

const OKANE: Series = {
  ...SPARTA,
  id: "okane-no-rekishi",
  title: "お金の歴史",
  anchor: ANCHOR_UNLOCATED,
  timeRange: TIME_RANGE_UNTIMED,
  region: "地域なし",
  season: 12,
  tags: ["経済", "概念史"],
};

const SECTIONS: SeriesPanelSections = { onMap: [SPARTA], unlocated: [OKANE] };

/** 絞り込まずに、`SPARTA` と `OKANE` のタグを並べるときのタグの絞り込みの props。 */
const TAG_FILTER_PROPS: Pick<
  ComponentProps<typeof SeriesPanel>,
  "tags" | "selectedTags" | "onSelectedTagsChange"
> = {
  tags: [
    { tag: "集団", seriesCount: 1 },
    { tag: "経済", seriesCount: 1 },
    { tag: "概念史", seriesCount: 1 },
  ],
  selectedTags: [],
  onSelectedTagsChange: () => {},
};

/** 地図に出ているシリーズの区画を返す。 */
function onMapSection(): HTMLElement {
  return screen.getByRole("region", { name: /地図に出ているシリーズ/ });
}

/** 位置なしのシリーズの区画を返す。 */
function unlocatedSection(): HTMLElement {
  return screen.getByRole("region", { name: /場所や時代をまたぐシリーズ/ });
}

/**
 * 開閉を親の代わりに持って `SeriesPanel` を描く。
 * `crossThemeEntry` を渡さなければ、横断テーマのモードに入るボタンを置かない。
 */
function OpenableSeriesPanel({
  crossThemeEntry = null,
  ...props
}: Omit<
  ComponentProps<typeof SeriesPanel>,
  "isOpen" | "onOpenChange" | "crossThemeEntry"
> & { crossThemeEntry?: ReactNode }) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <SeriesPanel
      {...props}
      crossThemeEntry={crossThemeEntry}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
    />
  );
}

/** 名前が `name` のボタンを押し、押した結果を反映するまで待つ時間を進める。 */
function pressButton(name: string | RegExp): void {
  vi.useFakeTimers();
  fireEvent.click(screen.getByRole("button", { name }));
  act(() => vi.advanceTimersByTime(PRESS_WAIT_MS));
  vi.useRealTimers();
}

/** 一覧の枠を返す。 */
function panelFrame(): HTMLElement {
  return screen.getByRole("complementary", { name: "コテンラジオのシリーズ" });
}

/** 一覧を閉じるボタンを押し、枠の閉じる動きを終える。 */
function closePanel(): void {
  fireEvent.click(screen.getByRole("button", { name: "一覧を閉じる" }));
  fireEvent.animationEnd(panelFrame());
}

describe("SeriesPanel", () => {
  it("地図に出ているシリーズと位置なしのシリーズを、別々の区画に並べる", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(onMapSection()).getByRole("button", { name: /スパルタ/ }),
    ).toBeVisible();
    expect(
      within(unlocatedSection()).getByRole("button", { name: /お金の歴史/ }),
    ).toBeVisible();
    expect(within(onMapSection()).queryByText("お金の歴史")).toBeNull();
  });

  it("渡された横断テーマのモードに入るボタンを、一覧パネルの中に置く", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        crossThemeEntry={<button type="button">横断テーマ</button>}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(panelFrame()).getByRole("button", { name: "横断テーマ" }),
    ).toBeVisible();
  });

  it("パネルの見出しで、並べているのがコテンラジオのシリーズだと言う", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("complementary", { name: "コテンラジオのシリーズ" }),
    ).toBeVisible();
  });

  it("シリーズを押すと、その id を渡して onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /お金の歴史/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("okane-no-rekishi");
  });

  it("地図に出ているシリーズが無ければ、その区画に無いことを文で言う", () => {
    render(
      <OpenableSeriesPanel
        sections={{ onMap: [], unlocated: [OKANE] }}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(onMapSection()).getByText(
        "この時代に地図に出ているシリーズはありません。",
      ),
    ).toBeVisible();
  });

  it("絞り込み中に地図に出ているシリーズが無ければ、選んだタグを持つシリーズがその区画に無いことを文で言う", () => {
    render(
      <OpenableSeriesPanel
        sections={{ onMap: [], unlocated: [OKANE] }}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        selectedTags={["経済"]}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(onMapSection()).getByText(
        "この時代に地図に出ているシリーズに、「経済」を持つものはありません。",
      ),
    ).toBeVisible();
  });

  it("タグの絞り込みでタグを押すと、そのタグを足した配列を渡して onSelectedTagsChange を呼ぶ", () => {
    const onSelectedTagsChange = vi.fn();

    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelectedTagsChange={onSelectedTagsChange}
        onSelect={vi.fn()}
      />,
    );
    pressButton(/経済/);

    expect(onSelectedTagsChange).toHaveBeenCalledExactlyOnceWith(["経済"]);
  });

  it("区画の見出しを押すとその区画のシリーズだけを隠し、もう一度押すと戻す", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );
    const onMapToggle = screen.getByRole("button", {
      name: /地図に出ているシリーズ/,
    });

    fireEvent.click(onMapToggle);

    expect(screen.queryByRole("button", { name: /スパルタ/ })).toBeNull();
    expect(screen.getByRole("button", { name: /お金の歴史/ })).toBeVisible();

    fireEvent.click(onMapToggle);

    expect(screen.getByRole("button", { name: /スパルタ/ })).toBeVisible();
  });

  it("パネル全体を閉じて開き直しても、閉じた区画は閉じたまま残る", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /場所や時代をまたぐシリーズ/ }),
    );
    closePanel();
    fireEvent.click(screen.getByRole("button", { name: "シリーズ一覧を開く" }));

    expect(screen.queryByRole("button", { name: /お金の歴史/ })).toBeNull();
    expect(screen.getByRole("button", { name: /スパルタ/ })).toBeVisible();
  });

  it("初期表示で、タグのボタンを一覧の上の一行に並べる", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(screen.getByRole("list", { name: "タグで絞り込む" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "タグで絞り込む" })).toBeNull();
  });

  it("区画の説明文を描かない", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByText(/スライダーが指す時代/)).toBeNull();
  });

  it("閉じるボタンで一覧を隠し、開くボタンで一覧を戻す", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    closePanel();

    expect(screen.queryByRole("button", { name: /スパルタ/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "シリーズ一覧を開く" }));

    expect(screen.getByRole("button", { name: /スパルタ/ })).toBeVisible();
  });

  it("一覧を閉じるボタンは、左へ閉じる向きのアイコンで描く", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "一覧を閉じる" }),
    ).toHaveAttribute("data-collapse-direction", "left");
  });

  it("一覧を閉じるボタンを押すと、閉じる動きが終わるまで一覧を残し、終わったら閉じる", () => {
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "一覧を閉じる" }));

    expect(screen.getByRole("button", { name: /スパルタ/ })).toBeVisible();

    fireEvent.animationEnd(panelFrame());

    expect(screen.queryByRole("button", { name: /スパルタ/ })).toBeNull();
  });

  it("動きを減らす設定では、一覧を閉じるボタンを押すと待たずに閉じる", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: true })),
    );
    render(
      <OpenableSeriesPanel
        sections={SECTIONS}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "一覧を閉じる" }));
    vi.unstubAllGlobals();

    expect(screen.queryByRole("button", { name: /スパルタ/ })).toBeNull();
  });
});
