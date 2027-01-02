/**
 * スマホの幅のシートに置いた詳細の中身（`SeriesDetailSheetBody`）の単体テストを置く。
 * 関心は、受け取ったシリーズに応じた表示と、利用者の操作に対する応答と、囲むシートとの連携である。
 *
 * jsdom は配置を計算しないので、実際の配置で決まる見え方は `tests/e2e/bottom-sheet/mobile-sheet.spec.ts` が検証する。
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
import BottomSheet from "@/components/bottom-sheet/BottomSheet";
import SeriesDetailSheetBody from "@/components/series-detail/SeriesDetailSheetBody";
import type { Episode } from "@/lib/schema/episode";
import { ERA_END_PRESENT, type EraList } from "@/lib/schema/era";
import { TIME_RANGE_UNTIMED, type TimedSeries } from "@/lib/schema/series";
import { DETAIL_SHEET_STAGES, type SheetStage } from "@/lib/sheet/sheet";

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
].map((series) => ({ series, placeName: null }));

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

/** 段のほかに、詳細の中身へ渡す値。 */
const DETAIL_PROPS = {
  series: SPARTA,
  placeName: "スパルタ",
  episodes: { kind: "loaded", episodes: [EPISODE] },
  relatedSeries: RELATED,
  contemporarySeries: CONTEMPORARIES,
  adjacentSeries: { before: null, after: null },
  eras: ERAS,
  presentEnd: 2026,
  highlight: { seriesId: null, onChange: () => {} },
  onSelect: () => {},
  onDeselect: () => true,
} satisfies Partial<ComponentProps<typeof SeriesDetailSheetBody>>;

/** `half` の段のシートの枠に入れた詳細を、段を state に持つ親と一緒に描く。 */
function SheetFixture(
  props: Partial<ComponentProps<typeof SeriesDetailSheetBody>>,
) {
  const [stage, setStage] = useState<SheetStage>("half");

  return (
    <div data-bottom-sheet data-testid="sheet" data-stage={stage}>
      <SeriesDetailSheetBody
        {...DETAIL_PROPS}
        stage={stage}
        onStageChange={setStage}
        {...props}
      />
    </div>
  );
}

/** 本物の `BottomSheet` に入れた詳細を、段と、シートが動いた後に取る高さを state に持つ親と一緒に描く。 */
function BottomSheetFixture() {
  const [stage, setStage] = useState<SheetStage>("half");
  const [targetHeight, setTargetHeight] = useState(0);

  return (
    <div data-testid="target-height" data-height={targetHeight}>
      <BottomSheet
        stage={stage}
        stages={DETAIL_SHEET_STAGES}
        onStageChange={setStage}
        label="詳細"
        testId="sheet"
        modeSwitch={null}
        eraSlider={null}
        onTargetHeightChange={setTargetHeight}
      >
        <SeriesDetailSheetBody
          {...DETAIL_PROPS}
          stage={stage}
          onStageChange={setStage}
        />
      </BottomSheet>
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

  it("注釈を持つシリーズでは、「諸説あり」のボタンを出し、注釈の文は閉じておく", () => {
    const note = "始まりの年は諸説の一つです。";

    render(
      <SheetFixture
        series={{ ...SPARTA, timeRangeNote: { kind: "uncertain", text: note } }}
      />,
    );

    expect(screen.getByRole("button", { name: "諸説あり" })).toBeVisible();
    expect(screen.getByText(note)).not.toBeVisible();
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

  it("half の段でタブを押すと、選んでいるタブでもシートを expanded の段へ広げる", () => {
    render(<SheetFixture />);
    fireEvent.click(screen.getByRole("button", { name: "エピソード" }));

    expect(screen.getByTestId("sheet")).toHaveAttribute(
      "data-stage",
      "expanded",
    );
  });

  it("half の段でエピソードの行を押すと、シートを expanded の段へ広げ、広がり終わってから配信のリンクを開く", async () => {
    const { finish } = renderWithSheetMotion();

    fireEvent.click(episodeRow());

    expect(screen.getByTestId("sheet")).toHaveAttribute(
      "data-stage",
      "expanded",
    );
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

  it("シートが広がって配信のリンクが開くのを待つ間も、押した行は data-open を持つ", async () => {
    const { finish } = renderWithSheetMotion();

    fireEvent.click(episodeRow());
    expect(episodeRow()).toHaveAttribute("data-open");

    await act(async () => finish());
    await waitFor(() => expect(togglePopover).toHaveBeenCalled());
    expect(episodeRow()).toHaveAttribute("data-open");
  });

  it("シートの広がる動きが途中で打ち切られたら、押した行は data-open を持たない状態へ戻る", async () => {
    const { cancel } = renderWithSheetMotion();

    fireEvent.click(episodeRow());
    await act(async () => cancel());

    await waitFor(() => expect(episodeRow()).not.toHaveAttribute("data-open"));
  });

  it("expanded の段でエピソードの行を押すと、待たずに配信のリンクを開き、スクロールしない", async () => {
    render(<SheetFixture stage="expanded" />);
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
      throw new Error("配信のリンクを出す中身が描かれていない");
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
      .getAllByText(/^重なり\d$/)
      .map((title) => title.textContent ?? "");
  }

  it("同じ時代のタブに件数を添え、押すとズームした era スライダーに、押せない選択中のシリーズと、年代が近い順に全件の行を並べる", () => {
    render(<SheetFixture />);

    expect(screen.getByRole("button", { name: /同じ時代\s*5/ })).toBeVisible();

    openContemporaryTab();

    const slider = within(screen.getByTestId("zoomed-era-slider"));

    expect(slider.getByText("スパルタ")).toBeVisible();
    expect(slider.queryByRole("button", { name: /スパルタ/ })).toBeNull();
    expect(getTitles(/^同じ時代のシリーズ$/)).toEqual([
      "重なり1",
      "重なり2",
      "重なり3",
      "重なり4",
      "重なり5",
    ]);
  });

  it("「古い順」を押すと全件が始まりの年の古い順に並び、「年代が近い順」で元の並びへ戻る", () => {
    render(<SheetFixture />);
    openContemporaryTab();
    fireEvent.click(screen.getByRole("button", { name: "古い順" }));

    expect(getTitles(/^同じ時代のシリーズ$/)).toEqual([
      "重なり2",
      "重なり4",
      "重なり1",
      "重なり3",
      "重なり5",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "年代が近い順" }));

    expect(getTitles(/^同じ時代のシリーズ$/)[0]).toBe("重なり1");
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
    expect(
      within(screen.getByTestId("zoomed-era-slider")).getByText("スパルタ"),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "年代が近い順" })).toBeNull();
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

describe("SeriesDetailSheetBody の中身の高さとシートの高さ", () => {
  /** 年代と地名とラベルが占める、区画の上端までの高さ（px）。 */
  const HEADER_HEIGHT_PX = 60;

  /** 画面の高さ 800px とルートの文字の大きさ 16px で、`expanded` の段が取れる最も高い高さ（px）。 */
  const MAX_EXPANDED_HEIGHT_PX = 712;

  /**
   * 詳細をシートに入れて描き、中身をすべて見せる高さ（px）が、選んだ区画の名前ごとに `contentHeights` の値になるようにする。
   * jsdom は配置を計算しないので、中身の末尾の要素の矩形で高さを決める。
   */
  function renderInBottomSheet(contentHeights: Record<string, number>): void {
    vi.stubGlobal("innerHeight", 800);
    document.documentElement.style.fontSize = "16px";
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe = vi.fn();
        disconnect = vi.fn();
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockReturnValue(
      HEADER_HEIGHT_PX,
    );
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const name = this.closest("section")?.getAttribute("aria-label") ?? "";
        const bottom = this.matches("[data-sheet-content-end]")
          ? contentHeights[name]
          : 0;

        return { top: 0, bottom, height: 0 } as DOMRect;
      },
    );
    render(<BottomSheetFixture />);
  }

  /** 名前に `label` を含むタブを押す。 */
  function pressTab(label: RegExp): void {
    fireEvent.click(screen.getByRole("button", { name: label }));
  }

  /** シートが動いた後に取る高さ（px）を返す。 */
  function getSheetHeight(): number {
    return Number(screen.getByTestId("target-height").dataset.height);
  }

  /** 最後に動かしたスクロールの行き先（px）を返す。 */
  function getLastScrollTop(): number {
    const [options] = vi.mocked(Element.prototype.scrollTo).mock.lastCall ?? [];

    return (options as ScrollToOptions).top ?? Number.NaN;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.documentElement.style.fontSize = "";
  });

  it("中身が大の段に収まるタブを押すと、シートは中身の高さまで広がり、年代とラベルを隠すスクロールをしない", () => {
    renderInBottomSheet({ エピソード: 500 });
    pressTab(/エピソード/);

    expect(screen.getByTestId("sheet")).toHaveAttribute(
      "data-stage",
      "expanded",
    );
    expect(getSheetHeight()).toBe(500);
    expect(getLastScrollTop()).toBe(0);
  });

  it("中身が大の段に収まらないタブを押すと、シートは最も高い高さまで広がり、年代とラベルを隠す位置までスクロールする", () => {
    renderInBottomSheet({ エピソード: MAX_EXPANDED_HEIGHT_PX + 1 });
    pressTab(/エピソード/);

    expect(getSheetHeight()).toBe(MAX_EXPANDED_HEIGHT_PX);
    expect(getLastScrollTop()).toBe(HEADER_HEIGHT_PX);
  });

  it("中身の高さが大の段とちょうど同じなら、年代とラベルを隠すスクロールをしない", () => {
    renderInBottomSheet({ エピソード: MAX_EXPANDED_HEIGHT_PX });
    pressTab(/エピソード/);

    expect(getSheetHeight()).toBe(MAX_EXPANDED_HEIGHT_PX);
    expect(getLastScrollTop()).toBe(0);
  });

  it("大の段のままタブを替えると、シートの高さとスクロールの位置が、替えた先の中身の長さに合わせて変わる", () => {
    renderInBottomSheet({ エピソード: 1200, 近い主題: 450, 同じ時代: 1000 });
    pressTab(/エピソード/);
    pressTab(/近い主題/);

    expect(getSheetHeight()).toBe(450);
    expect(getLastScrollTop()).toBe(0);

    pressTab(/同じ時代/);

    expect(getSheetHeight()).toBe(MAX_EXPANDED_HEIGHT_PX);
    expect(getLastScrollTop()).toBe(HEADER_HEIGHT_PX);
  });

  it("中身が収まるシリーズでエピソードの行を押しても、年代とラベルを隠すスクロールをしない", async () => {
    renderInBottomSheet({ エピソード: 500 });
    Object.assign(screen.getByTestId("sheet"), { getAnimations: () => [] });

    await act(async () => fireEvent.click(episodeRow()));

    expect(getSheetHeight()).toBe(500);
    expect(getLastScrollTop()).toBe(0);
  });
});
