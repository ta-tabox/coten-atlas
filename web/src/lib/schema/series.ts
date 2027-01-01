/**
 * コテンラジオのシリーズを書く `catalog/series.json` の zod スキーマと、欄に置ける値の定数と、検査の関数を置く。
 * `catalog/series.json` の形を、実行時に検査できるかたちで持つ。
 *
 * 年は西暦の整数で、負値が紀元前を表す（0 年は暦に存在しないが、区別しても得るものが無いので許す）。
 * 地図へ置く図形は持たない。
 * 図形は事物の側にあり、`locus.ts` が持つ。
 * zod の既定は未知のキーをエラーを出さずに取り除き、手書きの書き間違いや規約外の欄の混入がどこにも現れないので、スキーマに無いキーは拒否する。
 *
 * 描画も RSS 同期もこの形だけを前提にしてよい。
 * 渡された値を検査するだけで `catalog/` のパスは呼ぶ側が知るので、ファイルを読み込む関数はここが持たない。
 * 入口は parseSeries。
 */

import * as z from "zod";
import { getDuplicates } from "@/lib/schema/duplicates";
import { linksSchema } from "@/lib/schema/link";
import { trimmedNonEmptyStringSchema } from "@/lib/schema/text";

/**
 * シリーズが地図に代表点を持たないことを、`anchor` に置いて表す値。
 * 消費側がこの文字列を直に書かなくて済むよう、名前で配る。
 */
export const ANCHOR_UNLOCATED = "unlocated";

/**
 * シリーズが年代を持たないことを、`timeRange` に年の範囲の代わりに置いて表す値。
 * 置けるのは横断テーマ（`isCrossTheme`）のシリーズに限る。
 * 限る理由は docs/adr/20260910-untimed-concept-series.md が持つ。
 */
export const TIME_RANGE_UNTIMED = "untimed";

/**
 * `series.json` の `region` の欄に置ける区画の名前の並び。
 * 陸地を重ならないように割った区画と、区画を一つ選ぶと嘘になるシリーズが使う `地域なし` である。
 * 区画の境目は `.claude/skills/series-vocabulary/SKILL.md` の手順 6 が持つ。
 * 値を足すときは、この一覧と同じスキルの一覧を両方書き換え、足す理由を新しい ADR に書く。
 */
export const SERIES_REGIONS = [
  "日本",
  "朝鮮半島",
  "中国",
  "東南アジア",
  "南アジア",
  "中央ユーラシア",
  "西アジア",
  "アフリカ",
  "ヨーロッパ",
  "北アメリカ",
  "南アメリカ",
  "オセアニア",
  "地域なし",
] as const;

/** `SERIES_REGIONS` のうち、区画を一つ選ぶと嘘になるシリーズが置く値。 */
export const REGION_NONE = "地域なし" satisfies (typeof SERIES_REGIONS)[number];

/**
 * 詳細カードが `region` を地域として表示するので、表記のゆれで同じ区画が別の地域に見えないよう `SERIES_REGIONS` の閉じた集合に限る。
 */
export const seriesRegionSchema = z.enum(SERIES_REGIONS);

/**
 * `tags` へ最低 1 つ入れる種別。
 * そのシリーズの主語が誰かを表す。
 */
export const SERIES_CATEGORY_TAGS = [
  "人物",
  "集団",
  "出来事",
  "概念史",
] as const;

/**
 * `tags` へ種別と並べて入れてよい主題の語の一覧。
 * 関連シリーズ行は主題の語の等値の一致で関連を決めるので、同じ意味の新語や表記のゆれで関連が外れないよう、一覧に無い語を拒否する。
 *
 * 語を足す手順は skill `series-vocabulary` の手順 4（`tags`）が持つ。
 */
export const SERIES_TOPIC_TAGS = [
  "戦争",
  "政治",
  "宗教",
  "帝国",
  "思想",
  "技術",
  "幕末",
  "教育",
  "経済",
  "武士",
  "科学",
  "文学",
  "メディア",
  "遠征",
  "福祉",
  "性",
  "旅",
  "障害",
  "死",
  "外交",
  "美術",
  "三国志",
  "開拓",
  "虐殺",
  "奴隷",
] as const;

/**
 * 主題の語（`SERIES_TOPIC_TAGS`）のうち、多くのシリーズへ付き、共有していても主題が近いと読めない語。
 * 関連シリーズ行は、この語と種別の一致を関連として数えない。
 *
 * 主題の語を新しく足すときは、`戦争` のように多くのシリーズへ付く語かを判じ、そうならここへも足す。
 */
export const SERIES_BROAD_TOPIC_TAGS = [
  "戦争",
  "政治",
  "宗教",
  "帝国",
  "思想",
] as const satisfies readonly (typeof SERIES_TOPIC_TAGS)[number][];

/**
 * 年代の注釈の種類。
 * 詳細は `uncertain` のシリーズにだけ「諸説あり」の文字を出し、`basis` のシリーズにはアイコンだけを出す。
 *
 * - `uncertain`: 年が定まっていない
 * - `basis`: 年は確かで、どの出来事を始まりと終わりに採ったかの説明が要る
 */
export const TIME_RANGE_NOTE_KINDS = ["uncertain", "basis"] as const;

/** 詳細の年代に付ける注釈の、種類（`kind`）と、ボタンを押すと開く文（`text`）。 */
const timeRangeNoteSchema = z.strictObject({
  kind: z.enum(TIME_RANGE_NOTE_KINDS),
  text: trimmedNonEmptyStringSchema,
});

export type TimeRangeNoteValue = z.infer<typeof timeRangeNoteSchema>;

/**
 * タグ（`tag`）が種別の一覧（`SERIES_CATEGORY_TAGS`）の語なら true を返す。
 *
 * `as const` の並びの `includes` は引数に並びの語の型を要求するので、`string` の値は `some` で照らす。
 */
function isCategoryTag(tag: string): boolean {
  return SERIES_CATEGORY_TAGS.some((category) => category === tag);
}

/** タグ（`tag`）が主題の一覧（`SERIES_TOPIC_TAGS`）の語なら true を返す。 */
function isTopicTag(tag: string): boolean {
  return SERIES_TOPIC_TAGS.some((topic) => topic === tag);
}

/**
 * `tags` へ入れない時代名。
 * `eras.json` の区分と同じ粒度の語で、`timeRange` と era スライダーが既に表す。
 * `幕末` や `三国志` のようにそれより細かい時代の名は、主題として入れてよい。
 */
const ERA_GRADE_TAGS = [
  "先史",
  "古代",
  "中世",
  "近世",
  "近代",
  "19世紀",
  "20世紀",
  "戦後",
];

/**
 * 1 シリーズの `tags` の数の上限で、種別のタグも数に含める。
 * tag 絞り込みのパネルはカレントウィンドウのタグを全部並べるので、1 件あたりを絞らないと一覧が読めなくなる。
 */
const MAX_TAGS = 4;

/**
 * `title` に残さない番組内のコーナー名。
 * `title` はシリーズの主題を指す名の列で、コーナー名は主題でない。
 */
const TITLE_PREFIXES = ["ショート", "ジンブンガク"];

/** 年の範囲（`range`）の `start` が `end` より後なら、`ctx` へ報告する。 */
function reportReversedRange(
  range: { start: number; end: number },
  ctx: z.RefinementCtx,
): void {
  if (range.start > range.end) {
    ctx.addIssue({
      code: "custom",
      message: `timeRange が逆転している（start=${range.start} > end=${range.end}）`,
    });
  }
}

/**
 * 両端の年を含む年の範囲の zod スキーマ。
 * 負値は紀元前を指す。
 */
export const yearRangeSchema = z
  .strictObject({ start: z.int(), end: z.int() })
  .superRefine(reportReversedRange);

/** 主題が現在まで続いていて終わりの年が無いことを、`timeRange` の `end` に年の代わりに置いて表す値。 */
export const SERIES_END_PRESENT = "present";

/** 両端を年で持つ、シリーズの年代の範囲で、両端の年を含む。 */
export type SeriesTimeRange = {
  start: number;

  /** 主題が現在まで続いていれば、今の年になる。 */
  end: number;

  /**
   * 主題が現在まで続くシリーズだけが持つ。
   * `end` は比べるための年なので、文字にする側は年の代わりに「現在」と書く。
   */
  isOngoing?: true;
};

/**
 * シリーズの `timeRange` に置く、`start` と `end` の組の zod スキーマを返す。
 * `end` が `SERIES_END_PRESENT` なら、年を比べる側が終わりの年の有無を見分けずに済むよう、`presentEnd` の年に置き換え、主題が現在まで続いていることを `isOngoing` に残す。
 *
 * start == end の 1 年の出来事を表せるよう、両端を含む閉区間とする。
 * era の区間は半開（end を含まない）なので、重なりを判定する側は端の扱いを混同しない。
 */
function createSeriesTimeRangeSchema(presentEnd: number) {
  return z
    .strictObject({
      start: z.int(),
      end: z.union([z.int(), z.literal(SERIES_END_PRESENT)]),
    })
    .transform(
      ({ start, end }): SeriesTimeRange =>
        end === SERIES_END_PRESENT
          ? { start, end: presentEnd, isOngoing: true }
          : { start, end },
    )
    .superRefine(reportReversedRange);
}

/**
 * `approximateYears` に置ける、`timeRange` の端の名前。
 * 年表も絞り込みも `timeRange` の年をそのまま使い、詳細だけがこの端の年に「頃」を付ける。
 */
const approximateYearSchema = z.enum(["start", "end"]);

/**
 * `presentEnd` が無くても形の決まる欄の zod スキーマ。
 * `timeRange` は `createSeriesFieldsSchema` が足す。
 */
const seriesFixedFieldsSchema = z.strictObject({
  /** エピソードの `seriesId` と事物の `seriesId` が指す先。 */
  id: trimmedNonEmptyStringSchema,

  /**
   * シリーズの主題の名で、番組の題の「〇〇編」から「編」とコーナー名を除いた語。
   * 番組から引用してよいのは題号までなので、説明文をここへ入れない。
   */
  title: trimmedNonEmptyStringSchema,

  /**
   * 代表点の事物 id か、位置なしを表す `ANCHOR_UNLOCATED`。
   * そのシリーズの事物のうちどれが代表点かを示す欄であって、シリーズと事物の紐づけではない。
   * 紐づけは事物側の `seriesId` が担う。
   * 指す先が実在するかは 2 つのファイルを並べないと見えないので、`references.ts` が見る。
   */
  anchor: trimmedNonEmptyStringSchema,

  /**
   * 代表点が伝承の地のように確かでないとき、詳細の地名に括弧で添える短い語（`伝承地`）。
   * 位置なしのシリーズには置けない。
   */
  anchorNote: trimmedNonEmptyStringSchema.optional(),

  /**
   * 並立する説が数年ずれるだけの端で、詳細の年に「頃」を付ける。
   * 時期を持たないシリーズには置けない。
   */
  approximateYears: z.array(approximateYearSchema).min(1).optional(),

  /**
   * 年代の確かさか、年の採り方を利用者に伝える注釈。
   * 時期を持たないシリーズには置けない。
   * 置くシリーズと種類の条件は skill `series-vocabulary` の手順 7（`timeRange` を年で書くか時期なしにするか）が持つ。
   */
  timeRangeNote: timeRangeNoteSchema.optional(),

  /**
   * そのシリーズが扱う地理の広がりを表す区画。
   * 代表点の在り処ではないので、`anchor` の値とは独立に決まる。
   * `tags` と並べて、近接の判定（関連シリーズ行）が読む。
   */
  region: seriesRegionSchema,

  /**
   * 割当キーになる `itunes:season` の値。
   * 1 シリーズ = 1 値で、複数を束ねない。
   * 配信フィードに season が無いシリーズは持たず、代わりに `feedSeriesName` か `episodeGuids` を持つ。
   */
  season: z.int().positive().optional(),

  /**
   * `season` の無いシリーズの割当キーで、回の題名の末尾の `【COTEN RADIO <名前>編<回>】` の `<名前>`。
   * 題名の字面と一字でも違うと、どの回も割り当たらない。
   */
  feedSeriesName: trimmedNonEmptyStringSchema.optional(),

  /**
   * `season` が無く、回の題名の末尾にシリーズ名も無いシリーズの割当キーで、割り当てる回の RSS の `<guid>` を並べる。
   * 続きの回は guid を足すまで割り当たらないので、配信が終わったシリーズにだけ使う。
   */
  episodeGuids: z.array(trimmedNonEmptyStringSchema).min(1).optional(),

  /**
   * シリーズ単位の配信ページの URL を、配信基盤ごとに持つ欄。
   * 配信側にシリーズ単位のページが無いので、指す先は未決定である（当面は空）。
   */
  links: linksSchema,

  /**
   * 種別と主題のラベル。
   * 主題の近さは地図にも era スライダーにも現れないので、これだけが表す。
   */
  tags: z.array(trimmedNonEmptyStringSchema),
});

/**
 * シリーズ 1 件の、欄ごとの形だけを見る zod スキーマを返す。
 * 欄どうしの組み合わせは見ないので、外へは出さず、使う側は `createSeriesSchema` を呼ぶ。
 */
function createSeriesFieldsSchema(presentEnd: number) {
  return seriesFixedFieldsSchema.extend({
    /**
     * era スライダーのカレントウィンドウと比べる、シリーズが扱う年代の範囲（時期を持たなければ `TIME_RANGE_UNTIMED`）。
     * era スライダーのカレントウィンドウとの重なり率（0..1）をイージングに通した値が点の濃さになり、濃さの段で点の色が決まる。
     */
    timeRange: z.union([
      createSeriesTimeRangeSchema(presentEnd),
      z.literal(TIME_RANGE_UNTIMED),
    ]),
  });
}

type SeriesFields = z.infer<ReturnType<typeof createSeriesFieldsSchema>>;

/** `title` の規則に反する点を、報告する文の配列で返し、無ければ空の配列を返す。 */
function listTitleIssues({ title }: SeriesFields): string[] {
  return TITLE_PREFIXES.filter((name) => title.startsWith(name)).map(
    (name) => `title が番組内のコーナー名で始まっている: ${name}`,
  );
}

/**
 * シリーズが横断テーマかを返す。
 * 横断テーマは、種別が `概念史` だけで、地図に代表点を持たないシリーズである。
 *
 * 一覧の「横断テーマ」のタブは種別を見ず、地図に出ない位置なしのシリーズを全部並べる（`listCrossThemeSeries`）。
 */
function isCrossTheme({ tags, anchor }: SeriesFields): boolean {
  const categories = tags.filter(isCategoryTag);

  return (
    categories.length === 1 &&
    categories[0] === "概念史" &&
    anchor === ANCHOR_UNLOCATED
  );
}

/**
 * 時期なしのシリーズが置けない値を持つ点を、報告する文の配列で返し、無ければ空の配列を返す。
 * 時期を持つシリーズには空の配列を返す。
 */
function listUntimedIssues(series: SeriesFields): string[] {
  if (series.timeRange !== TIME_RANGE_UNTIMED) {
    return [];
  }

  const issues: string[] = [];

  if (!isCrossTheme(series)) {
    issues.push(
      `横断テーマ（tags の種別が概念史だけで、anchor が ${ANCHOR_UNLOCATED}）でない`,
    );
  }

  for (const key of ["approximateYears", "timeRangeNote"] as const) {
    if (series[key] !== undefined) {
      issues.push(`${key} がある`);
    }
  }

  return issues.map(
    (issue) => `timeRange が ${TIME_RANGE_UNTIMED} なのに、${issue}`,
  );
}

/** `approximateYears` が、終わりの年に「頃」を付けると指定しているかを返す。 */
function hasApproximateEnd({ approximateYears }: SeriesFields): boolean {
  return approximateYears?.includes("end") ?? false;
}

/**
 * 主題が現在まで続くシリーズが置けない値を持つ点を、報告する文の配列で返し、無ければ空の配列を返す。
 * 主題が終わったシリーズと時期なしのシリーズには空の配列を返す。
 *
 * 終わりの年があるときだけ意味を持つ欄か値をスキーマに足したら、その欄か値を置いていないかの検査を `listOngoingIssues` に足す。
 */
function listOngoingIssues(series: SeriesFields): string[] {
  if (series.timeRange === TIME_RANGE_UNTIMED || !series.timeRange.isOngoing) {
    return [];
  }

  const issues: string[] = [];

  if (hasApproximateEnd(series)) {
    issues.push("approximateYears に end がある");
  }

  return issues.map(
    (issue) => `timeRange の end が ${SERIES_END_PRESENT} なのに、${issue}`,
  );
}

/**
 * 位置なしのシリーズが置けない値を持つ点を、報告する文の配列で返し、無ければ空の配列を返す。
 * 代表点を持つシリーズには空の配列を返す。
 */
function listUnlocatedIssues({ anchor, anchorNote }: SeriesFields): string[] {
  return anchor === ANCHOR_UNLOCATED && anchorNote !== undefined
    ? [`anchor が ${ANCHOR_UNLOCATED} なのに、anchorNote がある`]
    : [];
}

/**
 * 回をシリーズへ割り当てるキーの欄の名前。
 * どの欄を選ぶかは、`docs/ARCHITECTURE.md`「エピソードをシリーズへ割り当てる欄の選び方」の表が正。
 * 割当キーの欄をスキーマに足したら、`ASSIGNMENT_KEYS` にも足す。
 */
const ASSIGNMENT_KEYS = ["season", "feedSeriesName", "episodeGuids"] as const;

/** 割当キーの欄（`ASSIGNMENT_KEYS`）がちょうど 1 つでない点を、報告する文の配列で返し、無ければ空の配列を返す。 */
function listAssignmentKeyIssues(series: SeriesFields): string[] {
  const issues: string[] = [];
  const keys = ASSIGNMENT_KEYS.filter((key) => series[key] !== undefined);

  if (keys.length === 0) {
    issues.push(`割当キー（${ASSIGNMENT_KEYS.join(" / ")}）が 1 つも無い`);
  }

  if (keys.length > 1) {
    issues.push(`割当キーが 2 つ以上ある: ${keys.join(" / ")}`);
  }

  return issues;
}

/** `tags` の規則に反する点を、報告する文の配列で返し、無ければ空の配列を返す。 */
function listTagIssues({ tags }: SeriesFields): string[] {
  const issues: string[] = [];

  if (!tags.some(isCategoryTag)) {
    issues.push(
      `tags に種別が 1 つも無い（${SERIES_CATEGORY_TAGS.join(" / ")} のどれかを入れる）`,
    );
  }

  if (tags.length > MAX_TAGS) {
    issues.push(`tags が ${MAX_TAGS} 個を超えている: ${tags.length} 個`);
  }

  // era と同じ粒度の時代名は専用の文言で報告するので、tags を z.enum にせずここで見る。
  for (const tag of tags) {
    if (ERA_GRADE_TAGS.includes(tag)) {
      issues.push(`tags に era と同じ粒度の時代名がある: ${tag}`);
    } else if (!isCategoryTag(tag) && !isTopicTag(tag)) {
      issues.push(
        `tags に種別でも主題の一覧（SERIES_TOPIC_TAGS）の語でもない語がある: ${tag}`,
      );
    }
  }

  return issues;
}

/**
 * `catalog/series.json` の要素 1 件の zod スキーマを返す。
 * 地図の描画・一覧パネル・詳細カード・RSS 同期の全部がここを読む。
 */
function createSeriesSchema(presentEnd: number) {
  return createSeriesFieldsSchema(presentEnd).superRefine((series, ctx) => {
    const messages = [
      ...listTitleIssues(series),
      ...listUntimedIssues(series),
      ...listOngoingIssues(series),
      ...listUnlocatedIssues(series),
      ...listAssignmentKeyIssues(series),
      ...listTagIssues(series),
    ];

    for (const message of messages) {
      ctx.addIssue({ code: "custom", message });
    }
  });
}

/**
 * `catalog/series.json` の全体の zod スキーマを返す。
 * `eras.json` と同じ素の配列で、GeoJSON ではない。
 *
 * `id` と割当キー（`ASSIGNMENT_KEYS`）の値の重複は `createSeriesListSchema` が拒否する。
 * `id` はエピソードと事物が指す先の鍵で、割当キーは同期が回のシリーズを探す鍵なので、重複すると指す先が一つに定まらない。
 */
export function createSeriesListSchema(presentEnd: number) {
  return z.array(createSeriesSchema(presentEnd)).superRefine((list, ctx) => {
    for (const id of getDuplicates(list.map((series) => series.id))) {
      ctx.addIssue({ code: "custom", message: `id が重複している: ${id}` });
    }

    for (const key of ASSIGNMENT_KEYS) {
      const values = list.flatMap<number | string>(
        (series) => series[key] ?? [],
      );

      for (const value of getDuplicates(values)) {
        ctx.addIssue({
          code: "custom",
          message: `${key} の値が重複している: ${value}`,
        });
      }
    }
  });
}

type SeriesListSchema = ReturnType<typeof createSeriesListSchema>;

/** `catalog/series.json` に書く、スキーマを通す前のシリーズの全件。 */
export type SeriesListInput = z.input<SeriesListSchema>;

export type SeriesList = z.infer<SeriesListSchema>;
export type Series = SeriesList[number];
export type ApproximateYear = z.infer<typeof approximateYearSchema>;

/**
 * 時期を持つシリーズ。
 * 年を比べる関数と年表の部品が、`timeRange` を年の範囲として読むために受け取る。
 */
export type TimedSeries = Series & { timeRange: SeriesTimeRange };

/** シリーズ（`series`）が時期を持つかを返す。 */
export function isTimedSeries(series: Series): series is TimedSeries {
  return series.timeRange !== TIME_RANGE_UNTIMED;
}

/**
 * `catalog/series.json` から読んだ値（`input`）を `createSeriesListSchema` のスキーマに通して返す。
 * 主題が現在まで続くシリーズの終わりは、`presentEnd` の年になる。
 * 合わなければ、どの要素のどこが合わないかを添えて投げる。
 */
export function parseSeries(input: unknown, presentEnd: number): SeriesList {
  const parsed = createSeriesListSchema(presentEnd).safeParse(input);

  if (!parsed.success) {
    throw new Error(
      `series がスキーマに合わない\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}
