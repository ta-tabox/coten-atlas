import { describe, expect, it } from "vitest";
import {
  createSeriesListSchema,
  parseSeries,
  SERIES_END_PRESENT,
  type SeriesList,
  TIME_RANGE_UNTIMED,
  yearRangeSchema,
} from "@/lib/schema/series";

/** 現在まで続くシリーズの終わりに置く年。 */
const PRESENT_END = 2026;

const seriesListSchema = createSeriesListSchema(PRESENT_END);

/** `PRESENT_END` を渡して `parseSeries` を呼ぶ。 */
function parseSeriesNow(input: unknown): SeriesList {
  return parseSeries(input, PRESENT_END);
}

/** docs/ARCHITECTURE.md「データモデル」の例をそのまま写した 1 件。 */
const sparta = {
  id: "sparta",
  title: "スパルタ",
  anchor: "sparta-city",
  timeRange: { start: -900, end: -200 },
  region: "ヨーロッパ",
  season: 2,
  links: {},
  tags: ["集団", "戦争"],
};

/** 正例を部分的に差し替えた 1 件を作る。 */
function seriesWith(overrides: Record<string, unknown>): unknown {
  return { ...sparta, ...overrides };
}

describe("createSeriesListSchema", () => {
  it("ARCHITECTURE の例をそのまま通す", () => {
    const parsed = parseSeriesNow([sparta]);

    expect(parsed[0].id).toBe("sparta");
  });

  it("位置なしの印を anchor に受ける", () => {
    const parsed = parseSeriesNow([seriesWith({ anchor: "unlocated" })]);

    expect(parsed[0].anchor).toBe("unlocated");
  });

  it("geometry を持つ 1 件を落とす", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ geometry: { type: "Point", coordinates: [22.43, 37.07] } }),
    ]);

    expect(result.success).toBe(false);
  });

  it("スキーマに無いキーを持つ 1 件を落とす", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ related: ["athens"] }),
    ]);

    expect(result.success).toBe(false);
  });

  it("summary を持つ 1 件を parseSeries が拒否する", () => {
    expect(() => parseSeriesNow([seriesWith({ summary: "" })])).toThrow();
  });

  it("id が重複した 2 件を落とす", () => {
    const result = seriesListSchema.safeParse([
      sparta,
      seriesWith({ season: 3 }),
    ]);

    expect(result.success).toBe(false);
  });

  it("同じ season を 2 シリーズが持つと落とす", () => {
    const result = seriesListSchema.safeParse([
      sparta,
      seriesWith({ id: "sparta-2" }),
    ]);

    expect(result.success).toBe(false);
  });
});

describe("割当キーの検査", () => {
  const seasonless = seriesWith({
    season: undefined,
    feedSeriesName: "スパルタ",
  });

  it("season が無くても、feedSeriesName があれば通す", () => {
    expect(seriesListSchema.safeParse([seasonless]).success).toBe(true);
  });

  it("season が無くても、episodeGuids があれば通す", () => {
    const listed = seriesWith({ season: undefined, episodeGuids: ["guid-1"] });

    expect(seriesListSchema.safeParse([listed]).success).toBe(true);
  });

  it.each([
    { label: "割当キーが 1 つも無い", overrides: { season: undefined } },
    {
      label: "season と feedSeriesName がある",
      overrides: { feedSeriesName: "スパルタ" },
    },
    {
      label: "season と episodeGuids がある",
      overrides: { episodeGuids: ["guid-1"] },
    },
    {
      label: "episodeGuids が空の",
      overrides: { season: undefined, episodeGuids: [] },
    },
  ])("$labelシリーズを拒否する", ({ overrides }) => {
    const result = seriesListSchema.safeParse([seriesWith(overrides)]);

    expect(result.success).toBe(false);
  });

  it("同じ guid を 2 シリーズの episodeGuids が持つと拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ season: undefined, episodeGuids: ["guid-1"] }),
      seriesWith({
        id: "sparta-2",
        season: undefined,
        episodeGuids: ["guid-2", "guid-1"],
      }),
    ]);

    expect(result.success).toBe(false);
  });

  it("同じ feedSeriesName を 2 シリーズが持つと拒否する", () => {
    const result = seriesListSchema.safeParse([
      seasonless,
      seriesWith({
        id: "sparta-2",
        season: undefined,
        feedSeriesName: "スパルタ",
      }),
    ]);

    expect(result.success).toBe(false);
  });
});

describe("手で書く欄の語彙の検査", () => {
  it("一覧に無い region を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ region: "ギリシア" }),
    ]);

    expect(result.success).toBe(false);
  });

  it("種別を 1 つも持たない tags を拒否する", () => {
    const result = seriesListSchema.safeParse([seriesWith({ tags: ["戦争"] })]);

    expect(result.success).toBe(false);
  });

  it("種別が 2 つある tags を受ける", () => {
    const parsed = parseSeriesNow([seriesWith({ tags: ["人物", "出来事"] })]);

    expect(parsed[0].tags).toEqual(["人物", "出来事"]);
  });

  it("tags が 5 個ある 1 件を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ tags: ["人物", "幕末", "思想", "教育", "戦争"] }),
    ]);

    expect(result.success).toBe(false);
  });

  it("era と同じ粒度の時代名を持つ tags を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ tags: ["集団", "古代"] }),
    ]);

    expect(result.success).toBe(false);
  });

  it("主題の一覧に無い語を持つ tags を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ tags: ["集団", "戦争史"] }),
    ]);

    expect(result.success).toBe(false);
  });

  it("主題の一覧に在る語だけを持つ tags を受ける", () => {
    const parsed = parseSeriesNow([seriesWith({ tags: ["人物", "教育"] })]);

    expect(parsed[0].tags).toEqual(["人物", "教育"]);
  });

  it("era より細かい時代名を持つ tags を受ける", () => {
    const parsed = parseSeriesNow([seriesWith({ tags: ["人物", "幕末"] })]);

    expect(parsed[0].tags).toEqual(["人物", "幕末"]);
  });

  it("番組内のコーナー名で始まる title を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ title: "ショート 紫式部" }),
    ]);

    expect(result.success).toBe(false);
  });
});

describe("yearRangeSchema", () => {
  it("紀元前を負値で受ける", () => {
    const parsed = yearRangeSchema.parse({ start: -800, end: -146 });

    expect(parsed.start).toBe(-800);
  });

  it("start と end が同じ年でも受ける", () => {
    expect(yearRangeSchema.safeParse({ start: 1600, end: 1600 }).success).toBe(
      true,
    );
  });

  it("start が end より後なら落とす", () => {
    const result = yearRangeSchema.safeParse({ start: 280, end: 180 });

    expect(result.success).toBe(false);
  });
});

describe("時期を持たないことを表す timeRange", () => {
  /** 種別が概念史だけで位置なしのシリーズへ差し替える欄。 */
  const untimedConcept = {
    anchor: "unlocated",
    timeRange: TIME_RANGE_UNTIMED,
    tags: ["経済", "概念史"],
  };

  it("種別が概念史だけで位置なしのシリーズなら受ける", () => {
    const parsed = parseSeriesNow([seriesWith(untimedConcept)]);

    expect(parsed[0].timeRange).toBe(TIME_RANGE_UNTIMED);
  });

  it("種別に人物を含むシリーズなら拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ ...untimedConcept, tags: ["人物", "概念史"] }),
    ]);

    expect(result.success).toBe(false);
  });

  it("代表点を持つシリーズなら拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ ...untimedConcept, anchor: "sparta-city" }),
    ]);

    expect(result.success).toBe(false);
  });
});

describe("主題が現在まで続くことを表す timeRange の end", () => {
  const ongoing = { timeRange: { start: 1967, end: SERIES_END_PRESENT } };

  it("終わりを presentEnd の年にし、続いていることを残す", () => {
    expect(parseSeriesNow([seriesWith(ongoing)])[0].timeRange).toEqual({
      start: 1967,
      end: PRESENT_END,
      isOngoing: true,
    });
  });

  it("presentEnd が始まりより前なら拒否する", () => {
    expect(() => parseSeries([seriesWith(ongoing)], 1966)).toThrow(/逆転/);
  });

  it('"present" 以外の文字列の end は拒否する', () => {
    expect(() =>
      parseSeriesNow([seriesWith({ timeRange: { start: 1967, end: "now" } })]),
    ).toThrow(/timeRange/);
  });

  it("approximateYears が終わりを指していれば拒否する", () => {
    expect(() =>
      parseSeriesNow([seriesWith({ ...ongoing, approximateYears: ["end"] })]),
    ).toThrow(/approximateYears に end がある/);
  });

  it("approximateYears が始まりだけを指していれば受ける", () => {
    expect(() =>
      parseSeriesNow([seriesWith({ ...ongoing, approximateYears: ["start"] })]),
    ).not.toThrow();
  });
});

describe("年代と代表点の不確かさを表す欄", () => {
  it("年代の注釈・「頃」を付ける端・地名の補足を持つシリーズを受ける", () => {
    const notes = {
      timeRangeNote: {
        kind: "uncertain",
        text: "始まりの年は諸説の一つです。",
      },
      approximateYears: ["start"],
      anchorNote: "伝承地",
    };

    expect(parseSeriesNow([seriesWith(notes)])[0]).toMatchObject(notes);
  });

  it.each([
    ["timeRangeNote", { kind: "basis", text: "最古の事例の年です。" }],
    ["approximateYears", ["start"]],
  ])("時期を持たないシリーズに %s があれば拒否する", (key, value) => {
    expect(() =>
      parseSeriesNow([
        seriesWith({
          anchor: "unlocated",
          timeRange: TIME_RANGE_UNTIMED,
          tags: ["概念史"],
          [key]: value,
        }),
      ]),
    ).toThrow(new RegExp(`${key} がある`));
  });

  it("位置なしのシリーズに anchorNote があれば拒否する", () => {
    expect(() =>
      parseSeriesNow([
        seriesWith({ anchor: "unlocated", anchorNote: "伝承地" }),
      ]),
    ).toThrow(/anchorNote がある/);
  });

  it.each([
    ["種類の無い", { text: "始まりの年は諸説の一つです。" }],
    ["一覧に無い種類の", { kind: "other", text: "始まりの年です。" }],
    ["文の無い", { kind: "uncertain" }],
  ])("%s注釈を拒否する", (_label, timeRangeNote) => {
    expect(() => parseSeriesNow([seriesWith({ timeRangeNote })])).toThrow(
      /timeRangeNote/,
    );
  });

  it("approximateYears に端の名前でない語があれば拒否する", () => {
    expect(() =>
      parseSeriesNow([seriesWith({ approximateYears: ["middle"] })]),
    ).toThrow();
  });
});

describe("parseSeries", () => {
  it("落とした理由を文脈付きで投げる", () => {
    expect(() => parseSeriesNow([seriesWith({ region: "ギリシア" })])).toThrow(
      /series/,
    );
  });
});
