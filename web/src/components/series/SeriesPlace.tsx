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
  /** 文字の大きさ・色・太さを親から引き継ぎ、ボタンの中に置ける `span` で描くか。 */
  inheritsTextStyle?: boolean;
};

/**
 * ピンのアイコンに続けて、「中国 · 苦県（伝承地）」の形で、広い範囲から順に描く。
 * 地域と地名の片方しか無ければその片方だけを出し、どちらも無ければ何も描かない。
 * `inheritsTextStyle` なら、文字の大きさ・色・太さを親から引き継ぎ、ボタンの中にも置ける `span` にする。
 *
 * 行の高さがシリーズごとに変わらないよう、折り返さず、幅に収まらない地名の末尾を省略する。
 */
export default function SeriesPlace({
  series,
  name,
  inheritsTextStyle = false,
}: SeriesPlaceProps) {
  const region = series.region === REGION_NONE ? null : series.region;
  const anchorNote = series.anchorNote ?? null;

  if (region === null && name === null) {
    return null;
  }

  const Root = inheritsTextStyle ? "span" : "p";

  return (
    <Root
      data-series-place
      className={
        inheritsTextStyle
          ? "flex min-w-0 items-center gap-1 whitespace-nowrap"
          : "flex min-h-5 items-center gap-1.5 text-[0.8125rem] whitespace-nowrap"
      }
    >
      <MapPinIcon
        className={
          inheritsTextStyle ? "size-3 flex-none" : "size-[13.5px] flex-none"
        }
      />
      {region !== null && (
        <span
          className={
            inheritsTextStyle ? "flex-none" : "flex-none font-bold text-ink"
          }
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
