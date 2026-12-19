"use client";

/**
 * シリーズを選ぶ一覧（タグの絞り込みの帯と、地図に出ているシリーズか横断テーマのシリーズの区画）の中身だけを描く。
 * 外枠と、一覧全体の開閉と、どちらの区画を出すかを切り替えるタブは持たない。
 *
 * 選択も絞り込みも保持しない。
 */

import SeriesPanelSection from "@/components/series-panel/SeriesPanelSection";
import SeriesPanelTagFilter from "@/components/series-panel/SeriesPanelTagFilter";
import { formatTagCondition } from "@/lib/format";
import type { PanelTag } from "@/lib/map/tag-filter";
import type { Series } from "@/lib/schema/series";

type SeriesPanelBodyProps = {
  /** `listSelectionPanelSeries` が並べた、地図に出ているシリーズ。 */
  seriesOnMap: Series[];
  /** `listCrossThemeSeries` が返した、位置なしのシリーズを `selectedTags` で絞ったもの。 */
  crossThemeSeries: Series[];
  /** true なら `crossThemeSeries`、false なら `seriesOnMap` の区画を出す。 */
  isCrossThemeOpen: boolean;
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
};

/** タグの絞り込みの帯の下に、地図に出ているシリーズの区画か、横断テーマの説明とシリーズの区画を置く。 */
export default function SeriesPanelBody({
  seriesOnMap,
  crossThemeSeries,
  isCrossThemeOpen,
  selectedSeriesId,
  onSelect,
  tags,
  selectedTags,
  onSelectedTagsChange,
}: SeriesPanelBodyProps) {
  return (
    <>
      <div className="shrink-0 border-b border-rule px-4 py-2">
        {/* タブの切り替えはタグの並び替えでないので、モードごとに描き直し、前のモードのタグの位置から滑らせない。 */}
        <SeriesPanelTagFilter
          key={isCrossThemeOpen ? "cross-theme" : "on-map"}
          tags={tags}
          selectedTags={selectedTags}
          onSelectedTagsChange={onSelectedTagsChange}
        />
      </div>

      {/* overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。 */}
      <div className="flex min-h-0 flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar px-2 pt-2 pb-1">
        {isCrossThemeOpen ? (
          <>
            <p className="px-2 text-[0.8125rem] text-ink-muted">
              場所や時代をまたいで、一つのテーマの歴史をたどるシリーズです。
            </p>
            <SeriesPanelSection
              sectionKey="cross-theme"
              label="横断テーマ"
              seriesList={crossThemeSeries}
              emptyNote={`横断テーマに、${formatTagCondition(selectedTags)}ものはありません。`}
              selectedSeriesId={selectedSeriesId}
              onSelect={onSelect}
            />
          </>
        ) : (
          <SeriesPanelSection
            sectionKey="on-map"
            label="地図に出ているシリーズ"
            seriesList={seriesOnMap}
            emptyNote={
              selectedTags.length === 0
                ? "この時代に地図に出ているシリーズはありません。"
                : `この時代に地図に出ているシリーズに、${formatTagCondition(selectedTags)}ものはありません。`
            }
            selectedSeriesId={selectedSeriesId}
            onSelect={onSelect}
          />
        )}
      </div>
    </>
  );
}
