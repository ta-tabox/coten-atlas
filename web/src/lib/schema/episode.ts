/**
 * エピソード（＝番組の 1 回）のスキーマ。
 * RSS から同期した自動層の形を持つ。
 *
 * ここが検査するのは**正規化後**の形で、正規化そのものは同期側の仕事である。
 * フィードの `pubDate` は RFC 822 で来るので、ISO 8601 へ直してから書く。
 * `guid` は初期の 5 件が先頭に空白の付いた URL なので、突き合わせのキーにする前に trim して書く。
 * 未正規化の値をここで直して受けると同期側の破れが見えなくなるので、直さずに拒否する。
 *
 * `season` が割当キーで、`seriesId` はそれを索引で検索した結果である。
 * どちらも持たない回（番外編・特別編・告知）があるので null を許す。
 *
 * 同期側がスキーマ外の欄を書いても、エラーを出さずに取り除かれると気付く場所が無いので、スキーマに無いキーは拒否する。
 *
 * 入口は parseEpisodes。
 */

import * as z from "zod";
import { getDuplicates } from "@/lib/schema/duplicates";
import { linksSchema } from "@/lib/schema/link";
import { trimmedNonEmptyStringSchema } from "@/lib/schema/text";

/** `episodes.json` の要素 1 件を、同期が正規化した後の形で検査する zod スキーマ。 */
export const episodeSchema = z
  .strictObject({
    /**
     * 差分同期が突き合わせに使う RSS の `<guid>`。
     * 大半は UUID だが、初期の 5 件だけ `<guid> https://anchor.fm/coten/episodes/94COTEN-RADIO-ebu6ld</guid>` のように先頭へ空白の付いた URL が来る。
     */
    guid: trimmedNonEmptyStringSchema,

    /**
     * フィードの `<title>` を写した、各回の題。
     * 末尾の基本形は `【COTEN RADIO 宗教改革編2】` だが、`編` の欠落・回番号でなく前後編・開き括弧の欠落で崩れる。
     * 末尾からシリーズ名を抽出しない。
     */
    title: trimmedNonEmptyStringSchema,

    /**
     * エピソード一覧の並び順。
     * これで足りるので `itunes:episode` は持たない。
     */
    pubDate: z.iso.datetime(),

    /**
     * 割当に使った season で、決め方は `src/lib/feed/assign.ts` が持つ。
     * season が決まらない回（番外編・特別編・告知）は null で、null の回は `seriesId` も必ず null になる。
     */
    season: z.int().positive().nullable(),

    /** `season` をシリーズ側の索引で引いた結果。 */
    seriesId: trimmedNonEmptyStringSchema.nullable(),

    /** 各基盤から取得した、この回のページの URL。 */
    links: linksSchema,
  })
  .superRefine((episode, ctx) => {
    // seriesId は season を索引で引いた結果なので、season の無い回に割当は存在しえない。
    if (episode.season === null && episode.seriesId !== null) {
      ctx.addIssue({
        code: "custom",
        message: `season が無いのに seriesId が割り当たっている（seriesId=${episode.seriesId}）`,
      });
    }
  });

/**
 * `episodes.json` の全体（エピソードの配列）を検査する zod スキーマ。
 *
 * `guid` の重複をここで拒否する。
 * 差分同期はこれを鍵に既存と突き合わせるので、重複すると同じ回が二度書かれたのか別の回なのかを見分けられない。
 */
export const episodeCollectionSchema = z
  .strictObject({
    syncedAt: z.iso.datetime(),
    episodes: z.array(episodeSchema),
  })
  .superRefine((collection, ctx) => {
    const guids = collection.episodes.map((episode) => episode.guid);

    for (const guid of getDuplicates(guids)) {
      ctx.addIssue({ code: "custom", message: `guid が重複している: ${guid}` });
    }
  });

export type Episode = z.infer<typeof episodeSchema>;
export type EpisodeCollection = z.infer<typeof episodeCollectionSchema>;

/**
 * `episodes.json` から読んだ値（`input`）を `episodeCollectionSchema` に通して返す。
 * 合わなければ、どの要素のどこが合わないかを添えて投げる。
 */
export function parseEpisodes(input: unknown): EpisodeCollection {
  const parsed = episodeCollectionSchema.safeParse(input);

  if (!parsed.success) {
    throw new Error(
      `episodes がスキーマに合わない\n${z.prettifyError(parsed.error)}`,
    );
  }

  return parsed.data;
}
