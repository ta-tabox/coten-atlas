"use client";

/**
 * シリーズを選ぶ一覧（タグの絞り込みの帯と、地図に出ているシリーズの区画）の中身だけを描く。
 * 外枠と、一覧全体の開閉は持たない。
 *
 * 選択も絞り込みも保持しない。
 */

import type { ReactNode } from "react";
import SeriesPanelSection from "@/components/series-panel/SeriesPanelSection";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";
import { formatTagCondition } from "@/lib/format";
import type { PanelTag } from "@/lib/map/tag-filter";
import type { Series } from "@/lib/schema/series";

type SeriesPanelBodyProps = {
  /** `listSelectionPanelSeries` が並べた、地図に出ているシリーズ。 */
  seriesOnMap: Series[];
  /** 選択が無ければ null。 */
  selectedSeriesId: string | null;
  onSelect: (seriesId: string) => void;
  /** 帯に並べる順は配列の順。 */
  tags: PanelTag[];
  /**
   * 絞り込みに使っているタグ。
   * 絞り込んでいなければ空配列。
   */
  selectedTags: string[];
  /** タグが押されたときに押したタグを足し引きした配列を、絞り込みが解除されたときに空配列を渡して呼ぶ。 */
  onSelectedTagsChange: (tags: string[]) => void;
  /**
   * タグの絞り込みの帯の下に置く、横断テーマのモードに入るボタン。
   * null なら置かない。
   */
  crossThemeOpenButton: ReactNode;
};

/** タグの絞り込みの帯と横断テーマのモードに入るボタンの下に、地図に出ているシリーズの区画を置く。 */
export default function SeriesPanelBody({
  seriesOnMap,
  selectedSeriesId,
  onSelect,
  tags,
  selectedTags,
  onSelectedTagsChange,
  crossThemeOpenButton,
}: SeriesPanelBodyProps) {
  // 地図の円の芯（`SERIES_CIRCLE_LAYER` の `circle-color`）と同じ色で塗った丸で、地図に点があることを示す。
  const onMapMarker = <span className="block size-2.5 rounded-full bg-dot" />;

  return (
    <>
      <div className="shrink-0 border-b border-rule px-4 py-2">
        <SeriesPanelTagFilter
          tags={tags}
          selectedTags={selectedTags}
          onSelectedTagsChange={onSelectedTagsChange}
        />
      </div>

      {crossThemeOpenButton !== null && (
        <div className="shrink-0 border-b border-rule px-4 py-2">
          {crossThemeOpenButton}
        </div>
      )}

      {/* overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。 */}
      <div className="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar px-2 pt-2 pb-1">
        <SeriesPanelSection
          sectionKey="on-map"
          heading="地図に出ているシリーズ"
          marker={onMapMarker}
          seriesList={seriesOnMap}
          emptyNote={
            selectedTags.length === 0
              ? "この時代に地図に出ているシリーズはありません。"
              : `この時代に地図に出ているシリーズに、${formatTagCondition(selectedTags)}ものはありません。`
          }
          selectedSeriesId={selectedSeriesId}
          onSelect={onSelect}
        />
      </div>
    </>
  );
}
