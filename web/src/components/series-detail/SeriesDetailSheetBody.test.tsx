/**
 * スマホの幅のシートに置いた詳細の中身（`SeriesDetailSheetBody`）の単体テストを置く。
 * どのタブを出してどの中身を見せるかと、タブ・エピソードの行・× の押下がどの段と操作になるかを検証する。
 *
 * jsdom は配置を計算しないので、スクロールの位置と、最後のエピソードまで辿り着けることは `tests/e2e/mobile-sheet.spec.ts` が検証する。
 */

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SeriesDetailSheetBody from "@/components/series-detail/SeriesDetailSheetBody";
import type { SheetStage } from "@/lib/map/sheet";
import type { Episode } from "@/lib/schema/episode";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";
import { TIME_RANGE_UNTIMED, type TimedSeries } from "@/lib/schema/series";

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

const OSMAN: TimedSeries = {
  ...SPARTA,
  id: "osman-teikoku",
  title: "オスマン帝国",
  tags: ["集団", "帝国"],
};

const EPISODE: Episode = {
  guid: "sparta-1",
  title: "【2-1】スパルタ編1",
  pubDate: "2026-08-19T21:00:00.000Z",
  season: 2,
  seriesId: "sparta",
  links: { spotify: "https://open.spotify.com/episode/0000000000000000000000" },
};

const RELATED = [{ series: OSMAN, sharedTags: ["帝国"] }];

const ERAS: EraList = [
  { id: "ancient", label: "古代", start: -1000, end: 550 },
  { id: "modern", label: "近代", start: 550, end: ERA_END_PRESENT },
];

/** `id` を題名にも使い、`start` から `end` までの期間を持つシリーズを返す。 */
function toTimedSeries(id: string, start: number, end: number): TimedSeries {
  return { ...SPARTA, id, title: id, timeRange: { start, end } };
}

/** `SPARTA` と年が重なる 5 件を、重なりの割合の大きい順に並べたもの。 */
const CONTEMPORARIES = [
  toTimedSeries("重なり1", -800, -200),
  toTimedSeries("重なり2", -900, -400),
  toTimedSeries("重なり3", -600, -200),
  toTimedSeries("重なり4", -850, -700),
  toTimedSeries("重なり5", -300, -190),
];

const togglePopover = vi.fn();

beforeEach(() => {
  togglePopover.mockClear();

  // jsdom は要素のスクロールとポップオーバーの操作を持たない。
  Element.prototype.scrollTo = vi.fn();
  HTMLElement.prototype.togglePopover = togglePopover;
});

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "scrollTo");
  Reflect.deleteProperty(HTMLElement.prototype, "togglePopover");
});

/** `list` の段のシートの枠に入れた詳細を、段を state に持つ親と一緒に描く。 */
function SheetFixture(
  props: Partial<ComponentProps<typeof SeriesDetailSheetBody>>,
) {
  const [stage, setStage] = useState<SheetStage>("list");

  return (
    <div data-bottom-sheet data-testid="sheet" data-stage={stage}>
      <SeriesDetailSheetBody
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [EPISODE] }}
        relatedSeries={RELATED}
        contemporarySeries={CONTEMPORARIES}
        adjacentSeries={{ before: null, after: null }}
        eras={ERAS}
        presentEnd={2026}
        stage={stage}
        onStageChange={setStage}
        onSelect={vi.fn()}
        onDeselect={() => true}
        {...props}
      />
    </div>
  );
}

/**
 * 詳細を描き、シートの高さの動きを、`finish` か `cancel` を呼ぶまで続く 1 つの動きに差し替える。
 */
function renderWithSheetMotion(): { finish: () => void; cancel: () => void } {
  let finish = () => {};
  let cancel = () => {};
  const finished = new Promise<void>((resolve, reject) => {
    finish = resolve;
    cancel = () => reject(new DOMException("打ち切り", "AbortError"));
  });

  render(<SheetFixture />);
  Object.assign(screen.getByTestId("sheet"), {
    getAnimations: () => [{ finished }],
  });

  return { finish, cancel };
}

/** エピソード `EPISODE` の行のボタンを返す。 */
function episodeRow(): HTMLElement {
  return screen.getByRole("button", { name: EPISODE.title });
}

describe("SeriesDetailSheetBody", () => {
  it("最初はエピソードのタブを選び、エピソードだけを見せる", () => {
    render(<SheetFixture />);

    expect(screen.getByRole("button", { name: "エピソード" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(episodeRow()).toBeVisible();
    expect(screen.queryByText("オスマン帝国")).toBeNull();
  });

  it("近い主題のタブに件数を添え、押すと中身が近い主題のシリーズへ入れ替わる", () => {
    render(<SheetFixture />);
    fireEvent.click(screen.getByRole("button", { name: /近い主題\s*1/ }));

    expect(screen.getByRole("button", { name: /オスマン帝国/ })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: EPISODE.title }),
    ).not.toBeInTheDocument();
  });

  it("YouTube の公式チャンネルへのリンクは、エピソードのタブを選んでいる間だけ出す", () => {
    render(<SheetFixture />);

    expect(screen.getByRole("link", { name: /YouTube/ })).toHaveAttribute(
      "href",
      "https://www.youtube.com/@cotenradio",
    );

    fireEvent.click(screen.getByRole("button", { name: /近い主題/ }));

    expect(screen.queryByRole("link", { name: /YouTube/ })).toBeNull();
  });

  it("近い主題が 0 件なら、近い主題のタブを出さない", () => {
    render(<SheetFixture relatedSeries={[]} />);

    expect(screen.queryByRole("button", { name: /近い主題/ })).toBeNull();
    expect(screen.getByRole("button", { name: "エピソード" })).toBeVisible();
  });

  it("list の段でタブを押すと、選んでいるタブでもシートを full の段へ広げる", () => {
    render(<SheetFixture />);
    fireEvent.click(screen.getByRole("button", { name: "エピソード" }));

    expect(screen.getByTestId("sheet")).toHaveAttribute("data-stage", "full");
  });

  it("list の段でエピソードの行を押すと、シートを full の段へ広げ、広がり終わってから配信のリンクを開く", async () => {
    const { finish } = renderWithSheetMotion();

    fireEvent.click(episodeRow());

    expect(screen.getByTestId("sheet")).toHaveAttribute("data-stage", "full");
    expect(togglePopover).not.toHaveBeenCalled();

    await act(async () => finish());
    await waitFor(() =>
      expect(togglePopover).toHaveBeenCalledExactlyOnceWith({
        force: true,
        source: episodeRow(),
      }),
    );
  });

  it("シートの広がる動きが途中で打ち切られたら、配信のリンクを開かない", async () => {
    const { cancel } = renderWithSheetMotion();

    fireEvent.click(episodeRow());
    await act(async () => {
      cancel();

      // 開く不具合があれば、スクロールが止まるのを待った後に開くので、それより長く待ってから見る。
      await new Promise((resolve) => setTimeout(resolve, 200));
    });

    expect(togglePopover).not.toHaveBeenCalled();
  });

  it("full の段でエピソードの行を押すと、待たずに配信のリンクを開き、スクロールしない", async () => {
    render(<SheetFixture stage="full" />);
    Object.assign(screen.getByTestId("sheet"), { getAnimations: () => [] });

    await act(async () => fireEvent.click(episodeRow()));

    expect(togglePopover).toHaveBeenCalledExactlyOnceWith({
      force: true,
      source: episodeRow(),
    });
    expect(Element.prototype.scrollTo).not.toHaveBeenCalled();
  });

  it("配信のリンクが開いているエピソードの行を押すと、閉じるのをブラウザに任せ、リンクを開き直さない", () => {
    const { container } = render(<SheetFixture />);
    const popover = container.querySelector("[data-listen-popover]");

    if (popover === null) {
      throw new Error("配信のリンクの並びが描かれていない");
    }

    // jsdom は ToggleEvent を持たない。
    fireEvent(
      popover,
      Object.assign(new Event("toggle"), { newState: "open" }),
    );

    // fireEvent は、既定の動作が止められると false を返す。
    expect(fireEvent.click(episodeRow())).toBe(true);
    expect(togglePopover).not.toHaveBeenCalled();
  });

  it("近い主題のシリーズを押すと、そのシリーズの id で onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(<SheetFixture onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: /近い主題/ }));
    fireEvent.click(screen.getByRole("button", { name: /オスマン帝国/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("osman-teikoku");
  });

  it("見出しの × を押すと onDeselect を呼び、押下を受けたら波を出す", () => {
    const onDeselect = vi.fn(() => true);
    const { container } = render(<SheetFixture onDeselect={onDeselect} />);

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(onDeselect).toHaveBeenCalledOnce();
    expect(container.querySelector("[data-press-ripple]")).not.toBeNull();
  });

  it("onDeselect が押下を受けなければ、× に波を出さない", () => {
    const { container } = render(<SheetFixture onDeselect={() => false} />);

    fireEvent.click(screen.getByRole("button", { name: "選択を解除" }));

    expect(container.querySelector("[data-press-ripple]")).toBeNull();
  });

  /** 同じ時代のタブを押し、中身を出す。 */
  function openContemporaryTab(): void {
    fireEvent.click(screen.getByRole("button", { name: /同じ時代/ }));
  }

  /** 名前が `label` の並びの行の、題名を上から順に返す。 */
  function getTitles(label: RegExp): string[] {
    const list = screen.getByRole("list", { name: label });

    return within(list)
      .getAllByText(/^(スパルタ|重なり\d)$/)
      .map((title) => title.textContent ?? "");
  }

  it("同じ時代のタブに件数を添え、押すとズームした era スライダーの下段に選択中のシリーズと上位 4 件だけを、その下に全件を並べる", () => {
    render(<SheetFixture />);

    expect(screen.getByRole("button", { name: /同じ時代\s*5/ })).toBeVisible();

    openContemporaryTab();

    expect(getTitles(/重なりの大きいシリーズ/)).toEqual([
      "スパルタ",
      "重なり1",
      "重なり2",
      "重なり3",
      "重なり4",
    ]);
    expect(getTitles(/^同じ時代のシリーズ$/)).toEqual([
      "重なり1",
      "重なり2",
      "重なり3",
      "重なり4",
      "重なり5",
    ]);
  });

  it("「年代順」を押すと全件が始まりの年の古い順に並び、「重なり順」で元の並びへ戻る", () => {
    render(<SheetFixture />);
    openContemporaryTab();
    fireEvent.click(screen.getByRole("button", { name: "年代順" }));

    expect(getTitles(/^同じ時代のシリーズ$/)).toEqual([
      "重なり2",
      "重なり4",
      "重なり1",
      "重なり3",
      "重なり5",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "重なり順" }));

    expect(getTitles(/^同じ時代のシリーズ$/)[0]).toBe("重なり1");
  });

  it("全件の行のうち、ズームした era スライダーに出ている 4 件だけに背景の色の指定を付ける", () => {
    const { container } = render(<SheetFixture />);

    openContemporaryTab();

    expect(container.querySelectorAll("[data-in-zoomed-slider]")).toHaveLength(
      4,
    );
  });

  it("年表の行を押すと、そのシリーズの id で onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(<SheetFixture onSelect={onSelect} />);
    openContemporaryTab();
    fireEvent.click(screen.getByRole("button", { name: /重なり5/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("重なり5");
  });

  it("同じ時代のシリーズが無ければ、無いことを知らせ、前後の最も近いシリーズを年数を添えて押せるカードで出す", () => {
    const onSelect = vi.fn();

    render(
      <SheetFixture
        contemporarySeries={[]}
        adjacentSeries={{
          before: toTimedSeries("前", -2800, -1000),
          after: toTimedSeries("後", -150, 100),
        }}
        onSelect={onSelect}
      />,
    );
    openContemporaryTab();

    expect(screen.getByText("同じ時代のシリーズはありません。")).toBeVisible();
    expect(getTitles(/重なりの大きいシリーズ/)).toEqual(["スパルタ"]);
    expect(screen.getByRole("button", { name: /100年前/ })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /50年後/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("後");
  });

  it("前か後に該当するシリーズが無い側は、押せない「なし」を出す", () => {
    render(
      <SheetFixture
        contemporarySeries={[]}
        adjacentSeries={{
          before: null,
          after: toTimedSeries("後", -150, 100),
        }}
      />,
    );
    openContemporaryTab();

    expect(screen.getByText("なし")).toBeVisible();
    expect(screen.queryByRole("button", { name: /前の時代/ })).toBeNull();
  });

  it("時期なしのシリーズでは、同じ時代のタブも年表も出さない", () => {
    render(
      <SheetFixture
        series={{ ...SPARTA, timeRange: TIME_RANGE_UNTIMED }}
        contemporarySeries={[]}
      />,
    );

    expect(screen.queryByRole("button", { name: /同じ時代/ })).toBeNull();
    expect(screen.queryByTestId("zoomed-era-slider")).toBeNull();
  });
});
