/**
 * 事物（`locus`、複数形 `loci`）を書く `catalog/loci.geojson` の zod スキーマと、検査の関数を置く。
 * `catalog/loci.geojson` の形を、実行時に検査できるかたちで持つ。
 * 事物とは、シリーズが地図の上に持つもののことである。
 *
 * シリーズと事物は 1 対多で、多の側にある `seriesId` が一の側を指す。
 * どの事物が代表点かはシリーズ側の `anchor` が示すので、役割の欄は持たない。
 * 通す geometry は Point だけである。
 * Point だけに限る理由は docs/adr/20260902-two-phase-location.md が持つ。
 *
 * 地図の source へ渡す形はここが組まない。
 * シリーズと一致する `timeRange` を年へ写すのはビルド時の仕事で、`catalog/` の形は動かさない。
 *
 * 入口は parseLoci。
 */

import * as z from "zod";
import { getDuplicates } from "@/lib/schema/duplicates";
import { pointSchema } from "@/lib/schema/geojson";
import { ANCHOR_UNLOCATED, seriesTimeRangeSchema } from "@/lib/schema/series";
import { trimmedNonEmptyStringSchema } from "@/lib/schema/text";

/**
 * シリーズの `timeRange` と同じことを表す値。
 * 消費側がこの文字列を直に書かなくて済むよう、名前で配る。
 */
export const TIME_RANGE_OF_SERIES = "series";

/**
 * 事物の `id` に置ける、`ANCHOR_UNLOCATED` と一致しない文字列。
 * 位置なしを表す値と同じ値を `id` に持つと、シリーズの `anchor` がその事物を指しているのか位置なしを宣言しているのかを読み分けられない。
 */
const locusIdSchema = trimmedNonEmptyStringSchema.refine(
  (id) => id !== ANCHOR_UNLOCATED,
  {
    message: `${ANCHOR_UNLOCATED} は位置なしの印なので、事物の id には使えない`,
  },
);

/**
 * 事物の `timeRange` に置ける値。
 * 年の閉区間か、シリーズの `timeRange` と同じことを表す `TIME_RANGE_OF_SERIES`。
 * 代表点はシリーズ全体を代表するので年を写さず、`TIME_RANGE_OF_SERIES` を置く（この決まりは 2 つのファイルを並べないと見えないので、`references.ts` が見る）。
 */
const locusTimeRangeSchema = z.union([
  seriesTimeRangeSchema,
  z.literal(TIME_RANGE_OF_SERIES),
]);

export const locusPropertiesSchema = z.strictObject({
  /** 事物間で一意な鍵。 */
  id: locusIdSchema,

  /**
   * この事物を持つシリーズを、シリーズの `id` で指す。
   * シリーズと事物の紐づけはこの欄だけが担う。
   */
  seriesId: trimmedNonEmptyStringSchema,

  timeRange: locusTimeRangeSchema,

  /**
   * 画面に出す日本語の地名。
   * `id` は地名を英語で書いたキーで画面に出す語ではないので、地点を文字で出すときはこの欄を読む。
   */
  name: trimmedNonEmptyStringSchema,
});

export const locusFeatureSchema = z.strictObject({
  /** GeoJSON が geometry と properties の対に要求する固定値。 */
  type: z.literal("Feature"),

  geometry: pointSchema,

  properties: locusPropertiesSchema,
});

/**
 * `catalog/loci.geojson` の全体の zod スキーマ。
 * MapLibre へ渡す source の元になる GeoJSON FeatureCollection である。
 *
 * `id` の重複をここで拒否する。
 * シリーズの `anchor` が指す先の鍵なので、重複すると引いた先が一つに定まらない。
 */
export const locusCollectionSchema = z
  .strictObject({
    type: z.literal("FeatureCollection"),
    features: z.array(locusFeatureSchema),
  })
  .superRefine((collection, ctx) => {
    const ids = collection.features.map((feature) => feature.properties.id);

    for (const id of getDuplicates(ids)) {
      ctx.addIssue({ code: "custom", message: `id が重複している: ${id}` });
    }
  });

export type Locus = z.infer<typeof locusFeatureSchema>;
export type LocusCollection = z.infer<typeof locusCollectionSchema>;
export type LocusTimeRange = z.infer<typeof locusTimeRangeSchema>;

/**
 * `catalog/loci.geojson` から読んだ値（`input`）を `locusCollectionSchema` に通して返す。
 * 合わなければ、どの要素のどこが合わないかを添えて投げる。
 */
export function parseLoci(input: unknown): LocusCollection {
  const parsed = locusCollectionSchema.safeParse(input);

  if (!parsed.success) {
    throw new Error(
      `loci がスキーマに合わない\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}
