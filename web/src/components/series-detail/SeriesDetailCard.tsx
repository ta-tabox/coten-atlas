"use client";

/**
 * 選ばれたシリーズ 1 件の詳細カードの枠を描く。
 * 中身は `SeriesDetailBody` が描く。
 */

import { useHeightMotion } from "@/components/motion/use-height-motion";
import { usePresenceMotion } from "@/components/motion/use-presence-motion";
import type { SeriesDetailValues } from "@/components/screen/layout-values";
import SeriesDetailBody, {
  SERIES_DETAIL_TITLE_ID,
} from "@/components/series-detail/SeriesDetailBody";
import CollapseButton from "@/components/shared/CollapseButton";

type SeriesDetailCardProps = SeriesDetailValues & {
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
 * 枠は開くと右上の角から広がって現れ、閉じると同じ角へ縮んで消えてから、開くボタンに替わる。
 * 枠の高さは中身の高さで、親の要素が縦の flex コンテナで高さの上限を持つなら、その上限まで縮む。
 * 開いたまま別のシリーズへ選び直して中身の高さが変わると、枠の高さも合わせて動かす。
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
  const cardRef = useHeightMotion<HTMLElement>();
  const { isPresent, motionClassName, motionProps } = usePresenceMotion(isOpen);

  if (!isPresent) {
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
      ref={cardRef}
      aria-labelledby={SERIES_DETAIL_TITLE_ID}
      {...motionProps}
      className={`flex min-h-0 w-[22rem] max-w-full origin-top-right flex-col overflow-hidden rounded-box border border-rule bg-paper px-5 py-4 font-body leading-[1.7] text-ink shadow-sm ${motionClassName}`}
    >
      <SeriesDetailBody
        series={series}
        placeName={placeName}
        episodes={episodes}
        relatedSeries={relatedSeries}
        onSelect={onSelect}
        closeButton={
          isCollapsible ? (
            <CollapseButton
              label="詳細を閉じる"
              direction="right"
              onClick={() => onOpenChange(false)}
            />
          ) : null
        }
      />
    </aside>
  );
}
