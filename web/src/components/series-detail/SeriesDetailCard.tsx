"use client";

/**
 * 選ばれたシリーズ 1 件の詳細カードの枠を描く。
 * 中身は `SeriesDetailBody` が描く。
 */

import { useClosingMotion } from "@/components/motion/use-closing-motion";
import SeriesDetailBody, {
  SERIES_DETAIL_TITLE_ID,
} from "@/components/series-detail/SeriesDetailBody";
import CollapseButton from "@/components/shared/CollapseButton";
import type { EpisodesState } from "@/lib/episodes";
import type { RelatedSeries } from "@/lib/map/related-series";
import type { Series } from "@/lib/schema/series";

type SeriesDetailCardProps = {
  series: Series;
  /**
   * 代表点の事物の地名。
   * 位置なしのシリーズは null。
   */
  placeName: string | null;
  /** `series` に割り当てられたエピソードと、その取得の状態。 */
  episodes: EpisodesState;
  /** `relatedSeriesOf` が近い順に選んだ、`series` に関連するシリーズと共有したタグ。 */
  relatedSeries: RelatedSeries[];
  onSelect: (seriesId: string) => void;
  onClose: () => void;
};

/**
 * `SeriesDetailBody` を、角丸と罫線の枠に入れて描く。
 * 枠は出るときに右上の角から広がって現れ、閉じるボタンを押すと同じ角へ縮んで消えてから `onClose` を呼ぶ。
 * 枠の高さは 36rem を上限にし、親の要素が縦の flex コンテナで高さの上限を持つなら、その上限まで縮む。
 */
export default function SeriesDetailCard({
  series,
  placeName,
  episodes,
  relatedSeries,
  onSelect,
  onClose,
}: SeriesDetailCardProps) {
  const { isClosing, close, finishClosing } = useClosingMotion(onClose);

  return (
    <aside
      aria-labelledby={SERIES_DETAIL_TITLE_ID}
      onAnimationEnd={finishClosing}
      className={`flex max-h-[36rem] min-h-0 w-[22rem] max-w-full origin-top-right flex-col overflow-hidden rounded-box border border-rule bg-paper px-5 py-4 font-body leading-[1.7] text-ink shadow-sm motion-reduce:animate-none ${isClosing ? "animate-sheet-collapse" : "animate-sheet-expand"}`}
    >
      <SeriesDetailBody
        series={series}
        placeName={placeName}
        episodes={episodes}
        relatedSeries={relatedSeries}
        onSelect={onSelect}
        closeButton={
          <CollapseButton
            label="詳細を閉じる"
            direction="right"
            onClick={close}
          />
        }
      />
    </aside>
  );
}
