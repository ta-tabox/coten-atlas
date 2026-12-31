/**
 * 地図のタイルを読まずに SVG で描く小さな地図の、描く範囲・陸地の輪郭・点のパスを組む純関数を置く。
 * 色と点の大きさは持たず、描く部品が決める。
 */

import { LAND_RINGS } from "@/lib/map/land-outline";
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
 * 陸地の輪郭（`landPath`）と、`loci` の各点に置いた長さ 0 の線（`dotsPath`）を、描く範囲（`viewBox`）と同じ座標で返す。
 * 範囲の外の点も `dotsPath` に含むので、描く側の SVG が切り取る。
 */
export function getStaticMap(loci: LocusCollection): {
  viewBox: string;
  landPath: string;
  dotsPath: string;
} {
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

  return { viewBox, landPath, dotsPath };
}
