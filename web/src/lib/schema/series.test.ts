import { describe, expect, it } from "vitest";
import {
  parseSeries,
  resolvePresentEnds,
  SERIES_END_PRESENT,
  seriesListSchema,
  seriesTimeRangeSchema,
  TIME_RANGE_UNTIMED,
} from "@/lib/schema/series";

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

describe("seriesListSchema", () => {
  it("ARCHITECTURE の例をそのまま通す", () => {
    const parsed = parseSeries([sparta]);

    expect(parsed[0].id).toBe("sparta");
  });

  it("位置なしの印を anchor に受ける", () => {
    const parsed = parseSeries([seriesWith({ anchor: "unlocated" })]);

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
    expect(() => parseSeries([seriesWith({ summary: "" })])).toThrow();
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

  it.each([
    { label: "どちらも無い", overrides: { season: undefined } },
    { label: "両方ある", overrides: { feedSeriesName: "スパルタ" } },
  ])("season と feedSeriesName が$labelシリーズを拒否する", ({ overrides }) => {
    const result = seriesListSchema.safeParse([seriesWith(overrides)]);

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
    const parsed = parseSeries([seriesWith({ tags: ["人物", "出来事"] })]);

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
    const parsed = parseSeries([seriesWith({ tags: ["人物", "教育"] })]);

    expect(parsed[0].tags).toEqual(["人物", "教育"]);
  });

  it("era より細かい時代名を持つ tags を受ける", () => {
    const parsed = parseSeries([seriesWith({ tags: ["人物", "幕末"] })]);

    expect(parsed[0].tags).toEqual(["人物", "幕末"]);
  });

  it("番組内のコーナー名で始まる title を拒否する", () => {
    const result = seriesListSchema.safeParse([
      seriesWith({ title: "ショート 紫式部" }),
    ]);

    expect(result.success).toBe(false);
  });
});

describe("seriesTimeRangeSchema", () => {
  it("紀元前を負値で受ける", () => {
    const parsed = seriesTimeRangeSchema.parse({ start: -800, end: -146 });

    expect(parsed.start).toBe(-800);
  });

  it("start と end が同じ年でも受ける", () => {
    expect(
      seriesTimeRangeSchema.safeParse({ start: 1600, end: 1600 }).success,
    ).toBe(true);
  });

  it("start が end より後なら落とす", () => {
    const result = seriesTimeRangeSchema.safeParse({ start: 280, end: 180 });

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
    const parsed = parseSeries([seriesWith(untimedConcept)]);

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

  it("始まりの年と組にすれば受ける", () => {
    expect(parseSeries([seriesWith(ongoing)])[0].timeRange).toEqual(
      ongoing.timeRange,
    );
  });

  it('"present" 以外の文字列の end は拒否する', () => {
    expect(() =>
      parseSeries([seriesWith({ timeRange: { start: 1967, end: "now" } })]),
    ).toThrow(/timeRange/);
  });

  it("approximateYears が終わりを指していれば拒否する", () => {
    expect(() =>
      parseSeries([seriesWith({ ...ongoing, approximateYears: ["end"] })]),
    ).toThrow(/approximateYears に end がある/);
  });

  it("approximateYears が始まりだけを指していれば受ける", () => {
    expect(() =>
      parseSeries([seriesWith({ ...ongoing, approximateYears: ["start"] })]),
    ).not.toThrow();
  });
});

describe("resolvePresentEnds", () => {
  it("現在まで続くシリーズの終わりを presentEnd の年にし、続いていることを残す", () => {
    const list = parseSeries([
      seriesWith({ timeRange: { start: 1967, end: SERIES_END_PRESENT } }),
    ]);

    expect(resolvePresentEnds(list, 2026)[0].timeRange).toEqual({
      start: 1967,
      end: 2026,
      isOngoing: true,
    });
  });

  it("終わりの年を持つシリーズと時期を持たないシリーズの timeRange を変えない", () => {
    const list = parseSeries([
      sparta,
      seriesWith({
        id: "okane",
        season: 12,
        anchor: "unlocated",
        timeRange: TIME_RANGE_UNTIMED,
        tags: ["概念史"],
      }),
    ]);

    expect(
      resolvePresentEnds(list, 2026).map(({ timeRange }) => timeRange),
    ).toEqual([sparta.timeRange, TIME_RANGE_UNTIMED]);
  });

  it("presentEnd が始まりより前なら throw する", () => {
    const list = parseSeries([
      seriesWith({ timeRange: { start: 1967, end: SERIES_END_PRESENT } }),
    ]);

    expect(() => resolvePresentEnds(list, 1966)).toThrow(/sparta/);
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

    expect(parseSeries([seriesWith(notes)])[0]).toMatchObject(notes);
  });

  it.each([
    ["timeRangeNote", { kind: "basis", text: "最古の事例の年です。" }],
    ["approximateYears", ["start"]],
  ])("時期を持たないシリーズに %s があれば拒否する", (key, value) => {
    expect(() =>
      parseSeries([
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
      parseSeries([seriesWith({ anchor: "unlocated", anchorNote: "伝承地" })]),
    ).toThrow(/anchorNote がある/);
  });

  it.each([
    ["種類の無い", { text: "始まりの年は諸説の一つです。" }],
    ["一覧に無い種類の", { kind: "other", text: "始まりの年です。" }],
    ["文の無い", { kind: "uncertain" }],
  ])("%s注釈を拒否する", (_label, timeRangeNote) => {
    expect(() => parseSeries([seriesWith({ timeRangeNote })])).toThrow(
      /timeRangeNote/,
    );
  });

  it("approximateYears に端の名前でない語があれば拒否する", () => {
    expect(() =>
      parseSeries([seriesWith({ approximateYears: ["middle"] })]),
    ).toThrow();
  });
});

describe("parseSeries", () => {
  it("落とした理由を文脈付きで投げる", () => {
    expect(() => parseSeries([seriesWith({ region: "ギリシア" })])).toThrow(
      /series/,
    );
  });
});
