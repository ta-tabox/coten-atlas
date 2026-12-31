/**
 * シリーズの代表点を打ち、半透明の白を重ねた、動かない飾りの地図を描く部品を置く。
 * 投影と描く範囲は持たず、`@/lib/map/static-map` が持つ。
 */

import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";
import { getStaticMap } from "@/lib/map/static-map";
import type { LocusCollection } from "@/lib/schema/locus";

/**
 * `loci` の代表点を打った地図を描き、上に載る本文より目立たないように半透明の白を重ねる。
 * 縦横比が合わない分は、地図の中央を残して端を切る。
 * カードの左右に地図が見えない幅では、地図の左端のヨーロッパだけを枠に収める。
 * 飾りなので、スクリーンリーダーには読ませない。
 */
export default function AboutMap({ loci }: { loci: LocusCollection }) {
  const { viewBox, landPath, dotsPath } = getStaticMap(loci);

  return (
    <div className="relative size-full overflow-hidden">
      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="h-full w-[350%] max-w-none lg:w-full"
        style={{ backgroundColor: BASEMAP_COLORS.water }}
      >
        <path d={landPath} fill={BASEMAP_COLORS.land} />
        {/* 点を長さ 0 の線の丸い端で描くと、地図の拡大率によらず直径が 10px に揃う。 */}
        <path
          d={dotsPath}
          className="stroke-dot"
          strokeWidth="10"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="absolute inset-0 bg-paper/50" />
    </div>
  );
}
