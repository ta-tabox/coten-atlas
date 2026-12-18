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
  /** `getRelatedSeries` が近い順に選んだ、`series` に関連するシリーズと共有したタグ。 */
  relatedSeries: RelatedSeries[];
  onSelect: (seriesId: string) => void;
  /**
   * カードを開いているか。
   * 地図の視野をカードの幅だけずらす親が読むので、親が持つ。
   */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** false なら、カードを閉じるボタンを出さない。 */
  isCollapsible: boolean;
};

/**
 * `SeriesDetailBody` を、角丸と罫線の枠に入れて描く。
 * 閉じている間は、枠の代わりに開くボタンだけを出す。
 * 枠は出るときに右上の角から広がって現れ、閉じるボタンを押すと同じ角へ縮んで消えてから、`onOpenChange` に false を渡して呼ぶ。
 * 枠の高さは中身の高さで、親の要素が縦の flex コンテナで高さの上限を持つなら、その上限まで縮む。
 */
export default function SeriesDetailCard({
  series,
  placeName,
  episodes,
  relatedSeries,
  onSelect,
  isOpen,
  onOpenChange,
  isCollapsible,
}: SeriesDetailCardProps) {
  const { isClosing, close, finishClosing } = useClosingMotion(() =>
    onOpenChange(false),
  );

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-expanded={false}
        className="origin-top-right animate-panel-in cursor-pointer rounded-box border border-rule bg-paper px-4 py-2 text-left font-body text-[0.9rem] font-bold text-ink shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point motion-reduce:animate-none"
      >
        詳細を開く
      </button>
    );
  }

  return (
    <aside
      aria-labelledby={SERIES_DETAIL_TITLE_ID}
      onAnimationEnd={finishClosing}
      className={`flex min-h-0 w-[22rem] max-w-full origin-top-right flex-col overflow-hidden rounded-box border border-rule bg-paper px-5 py-4 font-body leading-[1.7] text-ink shadow-sm motion-reduce:animate-none ${isClosing ? "animate-sheet-collapse" : "animate-sheet-expand"}`}
    >
      <SeriesDetailBody
        series={series}
        placeName={placeName}
        episodes={episodes}
        relatedSeries={relatedSeries}
        onSelect={onSelect}
        navigation={null}
        closeButton={
          isCollapsible ? (
            <CollapseButton
              label="詳細を閉じる"
              direction="right"
              onClick={close}
            />
          ) : null
        }
      />
    </aside>
  );
}
