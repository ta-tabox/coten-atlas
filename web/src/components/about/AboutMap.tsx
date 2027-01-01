/**
 * シリーズの代表点を置き、半透明の白を重ねた、動かない飾りの地図を描く部品を置く。
 * 図形は持たず、`src/app/about/map.svg/route.ts` がビルド時に書き出す画像を読む。
 */

import { BASE_PATH } from "@/lib/base-path";
import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";

/**
 * 地図の画像を枠いっぱいに描き、上に載る本文より目立たないように半透明の白を重ねる。
 * 縦横比が合わない分は、画像の側が地図の中央を残して端を切る。
 * カードの左右に地図が見えない幅では、地図の左端のヨーロッパだけを枠に収める。
 */
export default function AboutMap() {
  return (
    <div
      className="relative size-full overflow-hidden"
      style={{ backgroundColor: BASEMAP_COLORS.water }}
    >
      {/* biome-ignore lint/performance/noImgElement: static export は画像を最適化しないので、`next/image` を使っても軽くならない。 */}
      <img
        src={`${BASE_PATH}/about/map.svg`}
        alt=""
        className="h-full w-[350%] max-w-none lg:w-full"
      />
      <div className="absolute inset-0 bg-paper/50" />
    </div>
  );
}
