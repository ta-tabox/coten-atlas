/**
 * 検証するのは、props のシリーズとタグがパネルのどこに並ぶかと、パネル全体の開閉である。
 * 区画 1 つの表示は `SeriesPanelSection.test.tsx`、タグの絞り込みの表示は `SeriesPanelTagFilter.test.tsx`、シリーズ 1 件の表示は `SeriesPanelItem.test.tsx`、props に何を渡すかを決める配線は `DesktopMapOverlays.test.tsx` と `MapCanvas.test.tsx` が検証する。
 */

import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PRESS_WAIT_MS } from "@/components/motion/use-delayed-press";
import SeriesPanel from "@/components/series-panel/SeriesPanel";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
  type TimedSeries,
} from "@/lib/schema/series";

const SPARTA: TimedSeries = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団"],
};

const ROUSHI: TimedSeries = {
  ...SPARTA,
  id: "roushi-soushi",
  title: "老子・荘子",
  anchor: "chu",
  timeRange: { start: -571, end: -286 },
  region: "中国",
  season: 30,
  tags: ["思想"],
};

const SERIES_ON_MAP = [SPARTA, ROUSHI];

/** 絞り込まずに、3 つのタグを並べるときのタグの絞り込みの props。 */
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

/** スパルタを選び、老子・荘子が同じ時代のシリーズになるときの、年表の値。 */
const CONTEMPORARY = {
  selectedSeries: SPARTA,
  contemporarySeries: [{ series: ROUSHI, placeName: null }],
  adjacentSeries: { before: null, after: null },
  eras: [{ id: "ancient", label: "古代", start: -800, end: 550 }],
  presentEnd: 2026,
  highlight: { seriesId: null, onChange: () => {} },
} satisfies ComponentProps<typeof SeriesPanel>["contemporary"];

/** 選択中に、タグの絞り込みの列の代わりに出す文。 */
const PAUSED_NOTE = "タグの絞り込みは、選択を解除すると戻ります。";

/** 地図に出ているシリーズの区画を返す。 */
function onMapSection(): HTMLElement {
  return screen.getByRole("region", { name: /地図に出ているシリーズ/ });
}

/**
 * 開閉を親の代わりに持って `SeriesPanel` を描く。
 * `contemporary` を渡さなければ、年表でなく一覧を出す。
 * 横断テーマの props を渡さなければ、横断テーマのシリーズを持たない、地図に出ているシリーズの区画を出す一覧にし、タブを押しても何もしない。
 * `isCollapsible` を渡さなければ、一覧を閉じるボタンを出す。
 * `onDeselect` を渡さなければ、× の押下を受けて何もしない。
 * タグの列は閉じた状態から始める。
 */
function OpenableSeriesPanel({
  contemporary = null,
  crossThemeSeries = [],
  isCrossThemeOpen = false,
  onCrossThemeOpenChange = () => {},
  isCollapsible = true,
  onDeselect = () => true,
  ...props
}: Omit<
  ComponentProps<typeof SeriesPanel>,
  | "contemporary"
  | "isOpen"
  | "onOpenChange"
  | "crossThemeSeries"
  | "isCrossThemeOpen"
  | "onCrossThemeOpenChange"
  | "isCollapsible"
  | "onDeselect"
  | "isTagFilterOpen"
  | "onTagFilterOpenChange"
> & {
  contemporary?: ComponentProps<typeof SeriesPanel>["contemporary"];
  crossThemeSeries?: Series[];
  isCrossThemeOpen?: boolean;
  onCrossThemeOpenChange?: (isOpen: boolean) => void;
  isCollapsible?: boolean;
  onDeselect?: () => boolean;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const [isTagFilterOpen, setIsTagFilterOpen] = useState(false);

  return (
    <SeriesPanel
      {...props}
      contemporary={contemporary}
      isTagFilterOpen={isTagFilterOpen}
      onTagFilterOpenChange={setIsTagFilterOpen}
      crossThemeSeries={crossThemeSeries}
      isCrossThemeOpen={isCrossThemeOpen}
      onCrossThemeOpenChange={onCrossThemeOpenChange}
      isCollapsible={isCollapsible}
      onDeselect={onDeselect}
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
  it("地図に出ているシリーズを区画に並べ、位置なしのシリーズの区画を置かない", () => {
    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(onMapSection()).getByRole("button", { name: /スパルタ/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole("region", { name: /場所や時代をまたぐシリーズ/ }),
    ).toBeNull();
  });

  it("一覧パネルの中に区画を切り替えるタブを置き、横断テーマのタブを押すと onCrossThemeOpenChange に true を渡す", () => {
    const onCrossThemeOpenChange = vi.fn();

    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onCrossThemeOpenChange={onCrossThemeOpenChange}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(
      within(panelFrame()).getByRole("button", { name: /横断テーマ/ }),
    );

    expect(onCrossThemeOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("isCollapsible が false なら、一覧を閉じるボタンを出さない", () => {
    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        isCollapsible={false}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: "一覧を閉じる" })).toBeNull();
  });

  it("横断テーマを開いている間は、地図に出ているシリーズの区画の代わりに、横断テーマの説明とシリーズの区画を出す", () => {
    const okane: Series = {
      ...SPARTA,
      id: "okane-no-rekishi",
      title: "お金の歴史",
      anchor: ANCHOR_UNLOCATED,
      timeRange: TIME_RANGE_UNTIMED,
    };

    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        crossThemeSeries={[okane]}
        isCrossThemeOpen={true}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    expect(
      within(screen.getByRole("region", { name: "横断テーマ" })).getByRole(
        "button",
        { name: /お金の歴史/ },
      ),
    ).toBeVisible();
    expect(
      screen.getByText(
        "場所や時代をまたいで、一つのテーマの歴史をたどるシリーズです。",
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole("region", { name: /地図に出ているシリーズ/ }),
    ).toBeNull();
  });

  it("モードを切り替えても、行の現れる動きが付くよう、シリーズの列を作り直さずに中身を替える", () => {
    const panel = (isCrossThemeOpen: boolean) => (
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        crossThemeSeries={[ROUSHI]}
        isCrossThemeOpen={isCrossThemeOpen}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />
    );
    const getList = (name: string) =>
      within(screen.getByRole("region", { name })).getByRole("list");
    const { rerender } = render(panel(false));
    const list = getList("地図に出ているシリーズ");

    rerender(panel(true));

    expect(getList("横断テーマ")).toBe(list);
  });

  it("同じ時代の年表を渡すと、モードのタブを残したまま、地図の区画の代わりに年表を出す", () => {
    render(
      <OpenableSeriesPanel
        contemporary={CONTEMPORARY}
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={SPARTA.id}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );

    const section = screen.getByRole("region", {
      name: "同じ時代のシリーズ",
    });

    expect(
      within(section).getByRole("button", { name: /老子・荘子/ }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: /^地図のシリーズ/ }),
    ).toBeVisible();
    expect(
      screen.queryByRole("region", { name: "地図に出ているシリーズ" }),
    ).toBeNull();
  });

  it("年表のシリーズを押すと、その id を渡して onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(
      <OpenableSeriesPanel
        contemporary={CONTEMPORARY}
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={SPARTA.id}
        {...TAG_FILTER_PROPS}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /老子・荘子/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(ROUSHI.id);
  });

  it("年表の選択中のシリーズの × を押すと、onDeselect を呼ぶ", () => {
    const onDeselect = vi.fn(() => true);

    render(
      <OpenableSeriesPanel
        contemporary={CONTEMPORARY}
        onDeselect={onDeselect}
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={SPARTA.id}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /の選択を解除$/ }));

    expect(onDeselect).toHaveBeenCalledOnce();
  });

  it("選択を外すと、年表と一文を、地図の区画とタグの列に入れ替える", () => {
    /** 同じ時代の年表の値（`contemporary`）で、選択中か選択なしのパネルを描く。 */
    const panel = (contemporary: typeof CONTEMPORARY | null) => (
      <OpenableSeriesPanel
        contemporary={contemporary}
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={contemporary?.selectedSeries.id ?? null}
        {...TAG_FILTER_PROPS}
        selectedTags={["経済"]}
        onSelect={vi.fn()}
      />
    );
    const { rerender } = render(panel(CONTEMPORARY));

    rerender(panel(null));

    expect(screen.queryByText(PAUSED_NOTE)).toBeNull();
    expect(
      screen.queryByRole("region", { name: "同じ時代のシリーズ" }),
    ).toBeNull();
    expect(onMapSection()).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "タグで絞り込む" }),
    ).toBeInTheDocument();
  });

  it.each([
    { mode: "地図のシリーズ", contemporary: CONTEMPORARY },
    { mode: "横断テーマ", contemporary: null },
  ])(
    "$mode の選択中は、タグの列を隠し、タグを選んでいたときだけ、絞り込みが止まっていることの文を出す",
    ({ contemporary }) => {
      /** 絞り込みに使うタグ（`selectedTags`）を渡して、シリーズを選んでいるパネルを描く。 */
      const panel = (selectedTags: string[]) => (
        <OpenableSeriesPanel
          contemporary={contemporary}
          seriesOnMap={SERIES_ON_MAP}
          isCrossThemeOpen={contemporary === null}
          selectedSeriesId={SPARTA.id}
          {...TAG_FILTER_PROPS}
          selectedTags={selectedTags}
          onSelect={vi.fn()}
        />
      );
      const { unmount } = render(panel(["経済"]));

      expect(screen.getByText(PAUSED_NOTE)).toBeVisible();
      expect(screen.queryByRole("list", { name: "タグで絞り込む" })).toBeNull();

      unmount();
      render(panel([]));

      expect(screen.queryByText(PAUSED_NOTE)).toBeNull();
      expect(screen.queryByRole("list", { name: "タグで絞り込む" })).toBeNull();
    },
  );

  it("モードを切り替えても、タグの並び替えの動きが付くよう、タグの列を作り直さずに中身を替える", () => {
    const panel = (isCrossThemeOpen: boolean) => (
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
        crossThemeSeries={[ROUSHI]}
        isCrossThemeOpen={isCrossThemeOpen}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={vi.fn()}
      />
    );
    const getTagList = () =>
      screen.getByRole("list", { name: "タグで絞り込む" });
    const { rerender } = render(panel(false));
    const list = getTagList();

    rerender(panel(true));

    expect(getTagList()).toBe(list);
  });

  it("パネルの見出しで、並べているのがコテンラジオのシリーズだと言う", () => {
    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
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
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /老子・荘子/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("roushi-soushi");
  });

  it("地図に出ているシリーズが無ければ、その区画に無いことを文で言う", () => {
    render(
      <OpenableSeriesPanel
        seriesOnMap={[]}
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
        seriesOnMap={[]}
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
        seriesOnMap={SERIES_ON_MAP}
        selectedSeriesId={null}
        {...TAG_FILTER_PROPS}
        onSelectedTagsChange={onSelectedTagsChange}
        onSelect={vi.fn()}
      />,
    );
    pressButton("タグで絞り込む");
    pressButton(/経済/);

    expect(onSelectedTagsChange).toHaveBeenCalledExactlyOnceWith(["経済"]);
  });

  it("区画の説明文を描かない", () => {
    render(
      <OpenableSeriesPanel
        seriesOnMap={SERIES_ON_MAP}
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
        seriesOnMap={SERIES_ON_MAP}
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
        seriesOnMap={SERIES_ON_MAP}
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
        seriesOnMap={SERIES_ON_MAP}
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
        seriesOnMap={SERIES_ON_MAP}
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
