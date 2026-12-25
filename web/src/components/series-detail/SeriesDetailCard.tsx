"use client";

/**
 * 選ばれたシリーズ 1 件の詳細カードを描く。
 * 枠と開閉の動きは `CollapsiblePanel`、中身は `SeriesDetailBody` が描く。
 */

import type { SeriesDetailValues } from "@/components/screen/layout-values";
import SeriesDetailBody, {
  SERIES_DETAIL_TITLE_ID,
} from "@/components/series-detail/SeriesDetailBody";
import CollapseButton from "@/components/shared/CollapseButton";
import CollapsiblePanel from "@/components/shared/CollapsiblePanel";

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

/** `SeriesDetailBody` を、右の端へ閉じるパネルに入れて描き、`isCollapsible` なら閉じるボタンを付ける。 */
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
  return (
    <CollapsiblePanel
      isOpen={isOpen}
      onOpen={() => onOpenChange(true)}
      openLabel="詳細を開く"
      side="right"
      labelledBy={SERIES_DETAIL_TITLE_ID}
      className="w-[22rem] px-5 py-4 [--scroll-edge-bleed:--spacing(5)] leading-[1.7]"
    >
      {/* 別のシリーズへ選択を移したら、前のシリーズのスクロールの位置を引き継がずに描き直す。 */}
      <SeriesDetailBody
        key={series.id}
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
    </CollapsiblePanel>
  );
}
