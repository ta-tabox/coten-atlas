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
  /** 文字の大きさと色を親から引き継ぎ、`span` で描くか。 */
  isCompact?: boolean;
};

/**
 * ピンのアイコンに続けて、「中国 · 苦県（伝承地）」の形で、広い範囲から順に描く。
 * 地域と地名の片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 * `isCompact` なら、文字の大きさと色を親から引き継ぎ、ボタンの中にも置ける `span` にする。
 *
 * スマホのシートの最も低い段の高さがシリーズごとに変わらないよう、折り返さず、幅に収まらない地名の末尾を省略する。
 */
export default function SeriesPlace({
  series,
  name,
  isCompact = false,
}: SeriesPlaceProps) {
  const region = series.region === REGION_NONE ? null : series.region;
  const anchorNote = series.anchorNote ?? null;

  if (region === null && name === null) {
    return null;
  }

  const Root = isCompact ? "span" : "p";

  return (
    <Root
      data-series-place
      className={
        isCompact
          ? "flex min-w-0 items-center gap-1 whitespace-nowrap"
          : "flex min-h-5 items-center gap-1.5 text-[0.8125rem] whitespace-nowrap"
      }
    >
      <MapPinIcon
        className={isCompact ? "size-3 flex-none" : "size-[13.5px] flex-none"}
      />
      {region !== null && (
        <span
          className={isCompact ? "flex-none" : "flex-none font-bold text-ink"}
        >
          {region}
        </span>
      )}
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
    </Root>
  );
}
