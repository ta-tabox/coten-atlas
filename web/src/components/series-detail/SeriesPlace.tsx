/**
 * 詳細と年表のカードの場所の行として、シリーズの地域と代表点の地名を 1 行に描く部品を置く。
 * 地名の取得は持たない。
 */

import MapPinIcon from "@/components/icons/MapPinIcon";

type SeriesPlaceProps = {
  /** シリーズが扱う地域の名前で、地域を持たないシリーズは null。 */
  region: string | null;
  /** 代表点の事物の日本語の地名で、位置なしのシリーズは null。 */
  name: string | null;
  /** 地名に括弧で添える、点の場所が確かでないことを示す語で、無ければ null。 */
  anchorNote: string | null;
  /** 年表のカードの形（文字の大きさと色を親から引き継ぐ `span`）にするか。 */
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
  region,
  name,
  anchorNote,
  isCompact = false,
}: SeriesPlaceProps) {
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
