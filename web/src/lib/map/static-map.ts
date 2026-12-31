/**
 * 地図のタイルを読まずに SVG で描く小さな地図の、SVG の文字列を組む純関数を置く。
 * 海の色と上に重ねる白は持たず、画像を置く部品が塗る。
 */

import { BASEMAP_COLORS } from "@/lib/map/basemap-colors";
import { LAND_RINGS } from "@/lib/map/land-outline";
import { MAP_COLORS } from "@/lib/map/layers/shared";
import { toWorldPx } from "@/lib/map/mercator";
import type { LocusCollection } from "@/lib/schema/locus";

/**
 * SVG の座標を取る地図のズーム。
 * 座標を整数に丸めても、デスクトップの幅で輪郭が崩れない大きさにする。
 */
const ZOOM = 5;

/**
 * 描く範囲の北西と南東の角（経度と緯度）。
 * 中央に重なる本文のカードの左にヨーロッパ、右に日本が見えるように取り、`LAND_RINGS` が陸地を持つ範囲の内側に置く。
 */
const NORTH_WEST = [-12, 66.5] as const;
const SOUTH_EAST = [160, -13] as const;

/** 経度と緯度を、SVG のパスに書く「x y」の文字列へ直す。 */
function toPathPoint(coordinates: readonly [number, number]): string {
  const { x, y } = toWorldPx(coordinates, ZOOM);

  return `${Math.round(x)} ${Math.round(y)}`;
}

/**
 * 陸地の輪郭と、`loci` の各点に置いた丸を描いた、1 枚の SVG の文字列を返す。
 * 描く枠と縦横比が合わない分は、地図の中央を残して端を切る。
 */
export function getStaticMapSvg(loci: LocusCollection): string {
  const start = toWorldPx(NORTH_WEST, ZOOM);
  const end = toWorldPx(SOUTH_EAST, ZOOM);
  const viewBox = [start.x, start.y, end.x - start.x, end.y - start.y]
    .map(Math.round)
    .join(" ");

  const landPath = LAND_RINGS.map(
    (ring) => `M${ring.map(toPathPoint).join("L")}Z`,
  ).join("");

  const dotsPath = loci.features
    .map(({ geometry }) => `M${toPathPoint(geometry.coordinates)}h0`)
    .join("");

  // 点を長さ 0 の線の丸い端で描くと、地図の拡大率によらず直径が 10px に揃う。
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice">`,
    `<path d="${landPath}" fill="${BASEMAP_COLORS.land}"/>`,
    `<path d="${dotsPath}" stroke="${MAP_COLORS.dot}" stroke-width="10" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`,
    "</svg>",
  ].join("");
}
