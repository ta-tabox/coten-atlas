/**
 * 詳細カードの代表点の地名を文字で描く部品を置く。
 * 地名の取得と、行の並びと区切りは持たない。
 */

type SeriesPlaceProps = {
  name: string;
  /** 地名に括弧で添える、点の場所が確かでないことを示す語で、無ければ null。 */
  anchorNote: string | null;
};

/** 代表点の事物の日本語の地名（`name`）を、補足（`anchorNote`）があれば「苦県（伝承の生地）」の形で描く。 */
export default function SeriesPlace({ name, anchorNote }: SeriesPlaceProps) {
  return <span>{anchorNote === null ? name : `${name}（${anchorNote}）`}</span>;
}
