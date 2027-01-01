/**
 * 配信フィードの season を回ごとに訂正する表（`catalog/season-corrections.json`）の zod スキーマと、検査の関数を置く。
 * 訂正した season を割当にどう使うかは持たず、`src/lib/feed/assign.ts` が持つ。
 *
 * 訂正表は人間が書く手動層で、`catalog/season-corrections.json` の形を持つ。
 * 題名の `【NN-M】` と `itunes:season` から正しい season が決まらない回と、両者の食い違いを人間が確かめた回を、guid で名指して書く。
 * 番号の無いシリーズの回は訂正表に書かず、`docs/ARCHITECTURE.md`「エピソードをシリーズへ割り当てる欄の選び方」の表に従う。
 * zod の既定は未知のキーをエラーを出さずに取り除き、手書きの書き間違いがどこにも現れないので、スキーマに無いキーを拒否する。
 *
 * 入口は parseSeasonCorrections。
 */

import * as z from "zod";
import { getDuplicates } from "@/lib/schema/duplicates";
import { trimmedNonEmptyStringSchema } from "@/lib/schema/text";

export const seasonCorrectionSchema = z.strictObject({
  /**
   * 訂正する回の RSS の `<guid>`。
   * 同期は trim した guid で突き合わせるので、前後に空白を付けて書くと、どの回にも当たらない。
   */
  guid: trimmedNonEmptyStringSchema,

  /**
   * 割当に使う season。
   * null は、その回をどのシリーズにも割り当てないことを表す。
   */
  season: z.int().positive().nullable(),

  reason: trimmedNonEmptyStringSchema,
});

/**
 * `catalog/season-corrections.json` の全体（訂正表の行の配列）の zod スキーマ。
 *
 * 同じ guid の行が二つあると、どちらの season で割り当てるかが決まらないので、`guid` の重複を拒否する。
 */
export const seasonCorrectionListSchema = z
  .array(seasonCorrectionSchema)
  .superRefine((corrections, ctx) => {
    const guids = corrections.map((correction) => correction.guid);

    for (const guid of getDuplicates(guids)) {
      ctx.addIssue({ code: "custom", message: `guid が重複している: ${guid}` });
    }
  });

export type SeasonCorrection = z.infer<typeof seasonCorrectionSchema>;
export type SeasonCorrectionList = z.infer<typeof seasonCorrectionListSchema>;

/**
 * `catalog/season-corrections.json` から読んだ値（`input`）を `seasonCorrectionListSchema` に通して返す。
 * 合わなければ、どの行のどこが合わないかを添えて throw する。
 */
export function parseSeasonCorrections(input: unknown): SeasonCorrectionList {
  const parsed = seasonCorrectionListSchema.safeParse(input);

  if (!parsed.success) {
    throw new Error(
      `season の訂正表がスキーマに合わない\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}
