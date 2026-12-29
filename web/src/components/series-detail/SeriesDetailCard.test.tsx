/**
 * 検証するのは、props の `Series` と `EpisodesState` から何が表示されるかである。
 * props に何を渡すかを決める配線は `DesktopMapOverlays.test.tsx` と `MapCanvas.test.tsx` が検証する。
 */

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SeriesDetailCard from "@/components/series-detail/SeriesDetailCard";
import type { Episode } from "@/lib/schema/episode";
import {
  ANCHOR_UNLOCATED,
  type Series,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

/** エピソードのうち、カードが読む欄。 */
type EpisodeFixture = Pick<Episode, "guid" | "title" | "links">;

/** `fixture` の残りの欄を埋めて、スキーマを通る `Episode` を返す。 */
function toFixtureEpisode(fixture: EpisodeFixture): Episode {
  return {
    pubDate: "2026-08-19T21:00:00.000Z",
    season: 2,
    seriesId: "sparta",
    ...fixture,
  };
}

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

const TEISEI_ROMA: Series = {
  ...SPARTA,
  id: "teisei-roma",
  title: "帝政ローマ",
  anchor: "roma",
  timeRange: { start: -27, end: 476 },
  season: 66,
  tags: ["集団", "帝国"],
};

const OSMAN: Series = {
  ...SPARTA,
  id: "osman-teikoku",
  title: "オスマン帝国",
  anchor: "istanbul",
  timeRange: { start: 1299, end: 1922 },
  region: "西アジア",
  season: 20,
  tags: ["集団", "帝国", "戦争"],
};

const SPOTIFY_EPISODE_URL =
  "https://open.spotify.com/episode/0000000000000000000000";

const APPLE_EPISODE_URL =
  "https://podcasts.apple.com/jp/podcast/id1450522865?i=1000000000000";

const EPISODES: Episode[] = [
  toFixtureEpisode({
    guid: "sparta-1",
    title: "【2-1】スパルタ編1",
    links: {
      spotify: SPOTIFY_EPISODE_URL,
      "apple-podcasts": APPLE_EPISODE_URL,
    },
  }),
];

/** シリーズ `SPARTA` の詳細カードを、回の一覧を `episodes` にして描き、全文の題号が `title` の回の行を返す。 */
function renderEpisodeRow(episodes: Episode[], title: string): HTMLElement {
  render(
    <SeriesDetailCard
      series={SPARTA}
      placeName="スパルタ"
      episodes={{ kind: "loaded", episodes }}
      relatedSeries={[]}
      onSelect={vi.fn()}
      isOpen={true}
      onOpenChange={vi.fn()}
      isCollapsible={true}
    />,
  );

  // 括弧の無い題は、行に出す文と読み上げの文の両方に当たる。
  const row = screen.getAllByText(title)[0]?.closest("li");

  if (row === null || row === undefined) {
    throw new Error(`回の行が無い（title=${title}）`);
  }

  return row;
}

/** 注釈の文（`text`）を持つ吹き出しを返し、無ければ throw する。 */
function getNotePopover(text: string): HTMLElement {
  const popover = screen.getByText(text).closest<HTMLElement>("[popover]");

  if (popover === null) {
    throw new Error("注釈の文が吹き出しの中に無い");
  }

  return popover;
}

describe("SeriesDetailCard", () => {
  it("シリーズ名と、整形した年代と地名を出す", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByRole("heading", { name: "スパルタ" })).toBeVisible();
    expect(screen.getByText("前900年〜前200年")).toBeVisible();
    expect(screen.getByText("スパルタ", { selector: "span" })).toBeVisible();
  });

  it("時期を持たないシリーズは年代の行を出さない", () => {
    const okane: Series = {
      ...SPARTA,
      id: "okane-no-rekishi",
      title: "お金の歴史",
      anchor: ANCHOR_UNLOCATED,
      timeRange: TIME_RANGE_UNTIMED,
      region: "地域なし",
      season: 12,
      tags: ["経済", "概念史"],
    };

    render(
      <SeriesDetailCard
        series={okane}
        placeName={null}
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByRole("heading", { name: "お金の歴史" })).toBeVisible();
    expect(screen.queryByText(/\d+年/)).toBeNull();
  });

  it("代表点の地名を、年代と別の行に出す", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const row = screen.getByText("前900年〜前200年").closest("p");

    if (row === null) {
      throw new Error("年代の行が無い");
    }

    expect(within(row).queryByText("スパルタ")).toBeNull();
    expect(screen.getByText("スパルタ", { selector: "p span" })).toBeVisible();
  });

  it("位置なしのシリーズは地名を出さず、年代だけを出す", () => {
    render(
      <SeriesDetailCard
        series={{ ...SPARTA, anchor: ANCHOR_UNLOCATED }}
        placeName={null}
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByText("前900年〜前200年")).toBeVisible();
    expect(screen.queryByText("スパルタ", { selector: "p span" })).toBeNull();
  });

  it("時期も位置も持たないシリーズは、年代の行を出さず、場所の行に地域だけを出す", () => {
    render(
      <SeriesDetailCard
        series={{
          ...SPARTA,
          anchor: ANCHOR_UNLOCATED,
          timeRange: TIME_RANGE_UNTIMED,
        }}
        placeName={null}
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.queryByText(/年/)).toBeNull();
    expect(screen.getByText("ヨーロッパ").closest("p")).toHaveTextContent(
      /^ヨーロッパ$/,
    );
  });

  it("タグの行は、地域を入れず、tags を series の順に並べる", () => {
    render(
      <SeriesDetailCard
        series={{ ...SPARTA, tags: ["集団", "戦争"] }}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const labels = within(screen.getByRole("list", { name: "タグ" }));

    expect(
      labels.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["#集団", "#戦争"]);
  });

  it("region が地域なしで地名も無いシリーズは、場所の行を出さず、タグの行だけを出す", () => {
    render(
      <SeriesDetailCard
        series={{ ...SPARTA, region: "地域なし", tags: ["経済", "概念史"] }}
        placeName={null}
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const labels = within(screen.getByRole("list", { name: "タグ" }));

    expect(
      labels.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["#経済", "#概念史"]);
    expect(screen.queryByText("地域なし")).toBeNull();
  });

  it("タグは押せる要素でない", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const labels = within(screen.getByRole("list", { name: "タグ" }));

    expect(labels.queryAllByRole("button")).toEqual([]);
    expect(labels.queryAllByRole("link")).toEqual([]);
  });

  it("回の行は、題号から先頭と末尾の括弧を外して出し、行の左上の角のラベルに回の番号を出す", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-5",
          title: "【2-5】最強の兵士【COTEN RADIO スパルタ編5】",
          links: { spotify: SPOTIFY_EPISODE_URL },
        }),
      ],
      "【2-5】最強の兵士【COTEN RADIO スパルタ編5】",
    );

    expect(within(row).getByText("最強の兵士")).toBeVisible();

    const numberTag = within(row).getByText("5");

    expect(numberTag).toBeVisible();
    expect(numberTag).toHaveClass("absolute", "top-0", "left-0");
  });

  it("回の行は、title 属性を持たず、括弧を残した全文の題号を読み上げの名前に持つ", () => {
    const title = "【2-5】最強の兵士【COTEN RADIO スパルタ編5】";

    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{
          kind: "loaded",
          episodes: [
            toFixtureEpisode({
              guid: "sparta-5",
              title,
              links: { spotify: SPOTIFY_EPISODE_URL },
            }),
          ],
        }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByRole("button", { name: title })).not.toHaveAttribute(
      "title",
    );
  });

  it("題号の先頭に番号の括弧が無い回の行は、番号のラベルを出さない", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-special",
          title: "＜特別編＞スパルタを歩く",
          links: { spotify: SPOTIFY_EPISODE_URL },
        }),
      ],
      "＜特別編＞スパルタを歩く",
    );

    expect(row.querySelector("[data-episode-number]")).toBeNull();
  });

  it("配信リンクを持たない回の行も、title 属性を持たず、全文の題号を読み上げの名前に持つ", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-6",
          title: "【2-6】最後の王",
          links: {},
        }),
      ],
      "【2-6】最後の王",
    );

    expect(row.querySelector("[title]")).toBeNull();
    expect(
      within(row).getByRole("button", { name: "【2-6】最後の王" }),
    ).toBeInTheDocument();
  });

  it("回の行を押すボタンは、その回の配信リンクを出す中身を開く先に指す", () => {
    const row = renderEpisodeRow(EPISODES, "【2-1】スパルタ編1");
    const popoverId = within(row)
      .getByRole("button")
      .getAttribute("popovertarget");

    if (popoverId === null) {
      throw new Error("行のボタンが popovertarget を持たない");
    }

    const popover = row.ownerDocument.getElementById(popoverId);

    expect(popover).toHaveAttribute("popover", "auto");
    expect(
      within(popover as HTMLElement)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.getAttribute("href")),
    ).toEqual([SPOTIFY_EPISODE_URL, APPLE_EPISODE_URL]);
  });

  it("配信リンクを出す中身を開いている間だけ、行のボタンは data-open を持つ", () => {
    const row = renderEpisodeRow(EPISODES, "【2-1】スパルタ編1");
    const button = within(row).getByRole("button");
    const popover = row.querySelector("[data-listen-popover]");

    if (popover === null) {
      throw new Error("行に配信リンクを出す中身が無い");
    }

    fireEvent(
      popover,
      Object.assign(new Event("toggle"), { newState: "open" }),
    );

    expect(button).toHaveAttribute("data-open");

    fireEvent(
      popover,
      Object.assign(new Event("toggle"), { newState: "closed" }),
    );

    expect(button).not.toHaveAttribute("data-open");
  });

  it("回の URL を持つ基盤は、その回の URL を開くリンクを基盤の順に出す", () => {
    const row = renderEpisodeRow(EPISODES, "【2-1】スパルタ編1");

    expect(
      within(row)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.getAttribute("href")),
    ).toEqual([SPOTIFY_EPISODE_URL, APPLE_EPISODE_URL]);
  });

  it("リンクの名前は基盤名と、新しいタブで開くことを持つ", () => {
    const row = renderEpisodeRow(EPISODES, "【2-1】スパルタ編1");

    expect(
      within(row)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.textContent),
    ).toEqual([
      "Spotify（新しいタブで開く）",
      "Apple Podcasts（新しいタブで開く）",
    ]);
  });

  it("配信基盤のリンクを、opener と Referer を渡さずに別タブで開く", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    for (const link of screen.getAllByRole("link", { hidden: true })) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")?.split(" ")).toEqual(
        expect.arrayContaining(["noopener", "noreferrer"]),
      );
    }
  });

  it("Apple Podcasts の URL だけを持たない回は、Apple Podcasts を出さず、Spotify だけをリンクにする", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-2",
          title: "Spotify だけの回",
          links: { spotify: SPOTIFY_EPISODE_URL },
        }),
      ],
      "Spotify だけの回",
    );

    expect(
      within(row)
        .getAllByRole("link", { hidden: true })
        .map((link) => link.getAttribute("href")),
    ).toEqual([SPOTIFY_EPISODE_URL]);
    expect(within(row).queryByText(/Apple Podcasts/)).toBeNull();
  });

  it("配信リンクを持たない回の行は、リンクを持つ回と同じ見た目で、ヘッドホンのアイコンだけを出さない", () => {
    const linkedRow = renderEpisodeRow(EPISODES, "【2-1】スパルタ編1");
    const unlinkedRow = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-6",
          title: "【2-6】最後の王",
          links: {},
        }),
      ],
      "【2-6】最後の王",
    );
    const linkedButton = within(linkedRow).getByRole("button");
    const unlinkedButton = within(unlinkedRow).getByRole("button");

    expect(unlinkedButton.className).toBe(linkedButton.className);
    expect(linkedButton.querySelector("svg")).not.toBeNull();
    expect(unlinkedButton.querySelector("svg")).toBeNull();
  });

  it("配信リンクを持たない回の行を押すボタンは、聴けるリンクが無いことを伝える文を開く先に指す", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-6",
          title: "【2-6】最後の王",
          links: {},
        }),
      ],
      "【2-6】最後の王",
    );
    const popover = row.querySelector("[data-listen-popover]");

    expect(within(row).getByRole("button")).toHaveAttribute(
      "popovertarget",
      popover?.id,
    );
    expect(popover).toHaveTextContent("この回を聴けるリンクはありません。");
  });

  it("配信リンクを持たない回は、どの基盤も番組ページへ向けず、基盤の名前も出さない", () => {
    const row = renderEpisodeRow(
      [
        toFixtureEpisode({
          guid: "sparta-3",
          title: "リンク無しの回",
          links: {},
        }),
      ],
      "リンク無しの回",
    );

    expect(within(row).queryAllByRole("link", { hidden: true })).toEqual([]);
    expect(within(row).queryByText(/Spotify|Apple Podcasts/)).toBeNull();
  });

  it("YouTube は回ごとでなく、公式チャンネルへのリンクを 1 本だけ出す", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const youtubeLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.includes("youtube.com"));

    expect(youtubeLinks).toHaveLength(1);
    expect(youtubeLinks[0]).toHaveAttribute(
      "href",
      "https://www.youtube.com/@cotenradio",
    );
  });

  it("エピソードが 0 件でもシリーズの側は出る", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByRole("heading", { name: "スパルタ" })).toBeVisible();
    expect(
      screen.getByText("配信一覧にこのシリーズの回はまだありません。"),
    ).toBeVisible();
  });

  it("取得の途中は、回が無いのではなく読み込み中だと言う", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loading" }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.getByText("エピソードを読み込んでいます。")).toBeVisible();
  });

  it("取得に失敗したら、回が無いのではなく取れなかったと言う", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "error" }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(
      screen.getByText("エピソードの一覧を読み込めませんでした。"),
    ).toBeVisible();
  });

  it("関連するシリーズを、渡された順に押せる名前で並べる", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[
          { series: TEISEI_ROMA, sharedTags: ["帝政"] },
          { series: OSMAN, sharedTags: ["帝政", "遊牧"] },
        ]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const row = within(
      screen.getByRole("region", { name: "関連するシリーズ" }),
    );

    expect(
      row
        .getAllByRole("button")
        .map((button) => button.querySelector("span")?.textContent),
    ).toEqual(["帝政ローマ", "オスマン帝国"]);
  });

  it("関連するシリーズの名前の横に、共有したタグを・でつないで添える", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[{ series: OSMAN, sharedTags: ["帝政", "遊牧"] }]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    const button = screen.getByRole("button", { name: /オスマン帝国/ });

    expect(button.querySelector("[data-shared-tags]")?.textContent).toBe(
      "共有するタグ #帝政 #遊牧",
    );
  });

  it("関連するシリーズを押すと、そのシリーズの id で onSelect を呼ぶ", () => {
    const onSelect = vi.fn();

    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[
          { series: TEISEI_ROMA, sharedTags: ["帝政"] },
          { series: OSMAN, sharedTags: ["帝政", "遊牧"] },
        ]}
        onSelect={onSelect}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /オスマン帝国/ }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith("osman-teikoku");
  });

  it("関連するシリーズが無ければ、関連するシリーズの行を見出しごと出さない", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: [] }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(screen.queryByText("関連するシリーズ")).toBeNull();
  });

  it("閉じるボタンは、右へ閉じる向きのアイコンで描く", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />,
    );

    expect(
      screen.getByRole("button", { name: "詳細を閉じる" }),
    ).toHaveAttribute("data-collapse-direction", "right");
  });

  it("isCollapsible が false なら、閉じるボタンを出さない", () => {
    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={false}
      />,
    );

    expect(screen.queryByRole("button", { name: "詳細を閉じる" })).toBeNull();
  });

  it("閉じるボタンを押すと onOpenChange に false を渡して呼び、閉じると、縮む動きが終わってから「詳細を開く」のボタンに替わる", () => {
    const onOpenChange = vi.fn();
    const card = (isOpen: boolean) => (
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        isCollapsible={true}
      />
    );
    const { rerender } = render(card(true));

    fireEvent.click(screen.getByRole("button", { name: "詳細を閉じる" }));

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);

    rerender(card(false));

    expect(screen.queryByRole("button", { name: "詳細を開く" })).toBeNull();

    fireEvent.animationEnd(screen.getByRole("complementary"));

    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.getByRole("button", { name: "詳細を開く" })).toBeVisible();
  });

  it("別のシリーズを受け取ると、前のシリーズでスクロールした位置を引き継がず、先頭から見せる", () => {
    const card = (series: Series) => (
      <SeriesDetailCard
        series={series}
        placeName={null}
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />
    );
    const { container, rerender } = render(card(SPARTA));
    const scrollArea = () =>
      container.querySelector("[data-scroll-frame]") as HTMLElement;

    scrollArea().scrollTop = 60;
    rerender(card(SPARTA));

    expect(scrollArea().scrollTop).toBe(60);

    rerender(card(OSMAN));

    expect(scrollArea().scrollTop).toBe(0);
  });

  it("閉じている間は、詳細の代わりに「詳細を開く」のボタンだけを出し、押すと onOpenChange に true を渡して呼ぶ", () => {
    const onOpenChange = vi.fn();

    render(
      <SeriesDetailCard
        series={SPARTA}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={false}
        onOpenChange={onOpenChange}
        isCollapsible={true}
      />,
    );

    expect(screen.queryByRole("complementary")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "詳細を開く" }));

    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("年代の注釈を開いたまま別のシリーズに替えると、注釈が閉じた状態に戻る", () => {
    const renderCard = (series: Series) => (
      <SeriesDetailCard
        series={{
          ...series,
          timeRangeNote: { kind: "uncertain", text: `${series.title}の注釈` },
        }}
        placeName="スパルタ"
        episodes={{ kind: "loaded", episodes: EPISODES }}
        relatedSeries={[]}
        onSelect={vi.fn()}
        isOpen={true}
        onOpenChange={vi.fn()}
        isCollapsible={true}
      />
    );
    const { rerender } = render(renderCard(SPARTA));

    fireEvent(
      getNotePopover("スパルタの注釈"),
      Object.assign(new Event("toggle"), { newState: "open" }),
    );
    expect(screen.getByRole("button", { name: "諸説あり" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    rerender(renderCard(OSMAN));
    expect(screen.getByRole("button", { name: "諸説あり" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByText("オスマン帝国の注釈")).not.toBeVisible();
  });
});
