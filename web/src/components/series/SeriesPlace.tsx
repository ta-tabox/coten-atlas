/**
 * シリーズの地域と代表点の地名を 1 行に描く部品を置く。
 * 地名の取得は持たない。
 */

import MapPinIcon from "@/components/icons/MapPinIcon";
import { REGION_NONE, type Series } from "@/lib/schema/series";

type SeriesPlaceProps = {
  series: Series;
  /** 代表点の事物の日本語の地名で、位置なしのシリーズは null。 */
  name: string | null;
};

/** 地域か地名があって `SeriesPlace` が行を描くなら true を返し、区切りを前に置く呼び出し側が、区切りだけを残さないために使う。 */
export function hasSeriesPlace(series: Series, name: string | null): boolean {
  return series.region !== REGION_NONE || name !== null;
}

/**
 * ピンのアイコンに続けて、「中国 · 苦県（伝承地）」の形で、広い範囲から順に描く。
 * 地域と地名の片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 * 文字の大きさは持たず親から引き継ぎ、ボタンの中にも置けるよう、要素はすべて `span` にする。
 *
 * 行の高さがシリーズごとに変わらないよう、折り返さず、幅に収まらない地名の末尾を省略する。
 */
export default function SeriesPlace({ series, name }: SeriesPlaceProps) {
  const region = series.region === REGION_NONE ? null : series.region;
  const anchorNote = series.anchorNote ?? null;

  if (!hasSeriesPlace(series, name)) {
    return null;
  }

  return (
    <span
      data-series-place
      className="flex min-h-5 min-w-0 items-center gap-[0.45em] whitespace-nowrap"
    >
      <MapPinIcon className="size-[1.05em] flex-none" />
      {region !== null && <span className="flex-none">{region}</span>}
      {region !== null && name !== null && (
        <span aria-hidden="true" className="flex-none text-ink/35">
          ·
        </span>
      )}
      {name !== null && (
        <span className="min-w-0 truncate">
          {anchorNote === null ? name : `${name}（${anchorNote}）`}
        </span>
      )}
    </span>
  );
}
