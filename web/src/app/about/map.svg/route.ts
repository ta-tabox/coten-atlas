/**
 * `/about` の背景の地図を、SVG の画像ファイルとしてビルド時に書き出す Route Handler を置く。
 * 図形の組み立ては持たず、`@/lib/map/static-map` が持つ。
 */

import { loadLoci } from "@/lib/catalog-dir";
import { getStaticMapSvg } from "@/lib/map/static-map";

/** static export は、静的と宣言した Route Handler だけをファイルに書き出す。 */
export const dynamic = "force-static";

/** `catalog/` の代表点を置いた地図の SVG を返す。 */
export function GET(): Response {
  return new Response(getStaticMapSvg(loadLoci()), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
