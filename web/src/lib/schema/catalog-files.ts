/**
 * `catalog/` のどのファイルを、どのスキーマで検査するかの対応。
 *
 * 検査を回すのは `tests/catalog.test.ts` で、こちらはファイルを読まない。
 * 対応表と「検査されないファイルはどれか」の判定だけを持つので、fs を触らずに単体で試せる。
 *
 * ここに無いデータファイルが `catalog/` へ増えたら、それは検査の対象に入っていない。
 * エラーを出さずに見送ると「全部検査した」と「見つけられなかった」が同じ成功になるので、漏れを名指しで返す。
 */

import { parseEpisodes } from "@/lib/schema/episode";
import { parseEras } from "@/lib/schema/era";
import { parseLoci } from "@/lib/schema/locus";
import { parseSeasonCorrections } from "@/lib/schema/season-correction";
import { parseSeries } from "@/lib/schema/series";

/**
 * `catalog/` のファイル名をキー、そのファイルを検査する `parse*` の関数を値にした対応表。
 * 関数の `presentEnd` は、`series.json` の現在まで続くシリーズの終わりに置く年である。
 * `episodes.json` は同期が初めて書くので、それまでは実在しない。
 */
export const CATALOG_VALIDATORS = new Map<
  string,
  (input: unknown, presentEnd: number) => unknown
>([
  ["eras.json", parseEras],
  ["series.json", parseSeries],
  ["loci.geojson", parseLoci],
  ["episodes.json", parseEpisodes],
  ["season-corrections.json", parseSeasonCorrections],
]);

/**
 * `unvalidatedNames` がデータファイルと見なす拡張子。
 * `LICENSE` のような添え物はデータではないので数えない。
 */
const CATALOG_EXTENSIONS = [".json", ".geojson"];

/**
 * 渡したファイル名のうち、検査する関数を持たないデータファイルを返す。
 * 対応表に載っているものと、データでないファイル（`LICENSE` など）は除く。
 */
export function unvalidatedNames(fileNames: readonly string[]): string[] {
  return fileNames
    .filter((name) => CATALOG_EXTENSIONS.some((ext) => name.endsWith(ext)))
    .filter((name) => !CATALOG_VALIDATORS.has(name))
    .sort();
}
