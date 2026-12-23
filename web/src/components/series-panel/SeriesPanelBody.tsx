"use client";

/**
 * シリーズを選ぶ一覧（地図に出ているシリーズか横断テーマのシリーズの区画）の中身だけを描く。
 * 外枠と、一覧全体の開閉と、どちらの区画を出すかの切り替えと、タグの絞り込みの行は持たない。
 *
 * 選択も絞り込みも保持しない。
 */

import FadeSwap from "@/components/motion/FadeSwap";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesPanelSection from "@/components/series-panel/SeriesPanelSection";
import { formatTagCondition } from "@/lib/format";

type SeriesPanelBodyProps = Omit<
  SeriesListValues,
  "tags" | "onSelectedTagsChange"
> & {
  onSelect: (seriesId: string) => void;
};

/** 縦にスクロールする枠の中に、地図に出ているシリーズの区画か、横断テーマの説明とシリーズの区画を置く。 */
export default function SeriesPanelBody({
  seriesOnMap,
  crossThemeSeries,
  isCrossThemeOpen,
  selectedSeriesId,
  onSelect,
  selectedTags,
}: SeriesPanelBodyProps) {
  // overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
  return (
    <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar px-2 pt-2 pb-1">
      <FadeSwap
        contentKey={isCrossThemeOpen ? "cross-theme" : "on-map"}
        className="flex flex-col gap-3"
      >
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
      </FadeSwap>
    </div>
  );
}
