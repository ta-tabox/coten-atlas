"use client";

/**
 * シリーズの一覧パネルを、区画を切り替えるタブと、タグの絞り込みと、地図に出ているシリーズか横断テーマのシリーズの区画で表示し、シリーズの押下を選択として、タグの押下を絞り込みとして返す。
 *
 * 選択も絞り込みも保持しない。
 * 選択中のシリーズと絞り込みに使うタグは props で受け取り、押されたシリーズの id は `onSelect`、選び直したタグは `onSelectedTagsChange`、押されたタブのモードは `onCrossThemeOpenChange` で返す。
 * どのシリーズを区画に入れるかは `@/lib/map/series-panel` が決める。
 */

import { useId } from "react";
import type { SeriesListValues } from "@/components/screen/layout-values";
import SeriesListModeTabs from "@/components/series-panel/SeriesListModeTabs";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesPanelTagFilterRow from "@/components/series-panel/SeriesPanelTagFilterRow";
import CollapseButton from "@/components/shared/CollapseButton";
import CollapsiblePanel from "@/components/shared/CollapsiblePanel";

type SeriesPanelProps = SeriesListValues & {
  onSelect: (seriesId: string) => void;
  onCrossThemeOpenChange: (isOpen: boolean) => void;
  /**
   * 一覧を開いているか。
   * 地図の視野を一覧の幅だけずらす親が読むので、親が持つ。
   */
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** false なら、一覧を閉じるボタンを出さない。 */
  isCollapsible: boolean;
};

/** 区画を切り替えるタブとタグの絞り込みと区画を、左の端へ閉じるパネルに並べて描く。 */
export default function SeriesPanel({
  onCrossThemeOpenChange,
  isOpen,
  onOpenChange,
  isCollapsible,
  onSelect,
  ...list
}: SeriesPanelProps) {
  const titleId = useId();

  return (
    <div data-series-panel className="flex min-h-0 flex-col">
      <CollapsiblePanel
        isOpen={isOpen}
        onOpen={() => onOpenChange(true)}
        openLabel="シリーズ一覧を開く"
        side="left"
        labelledBy={titleId}
        className="py-3 leading-[1.6]"
      >
        <header className="flex items-center gap-3 border-b border-rule px-4 pb-2">
          <h2
            id={titleId}
            className="grow font-heading text-[1.05rem] font-bold text-heading"
          >
            コテンラジオのシリーズ
          </h2>

          {isCollapsible && (
            <CollapseButton
              label="一覧を閉じる"
              direction="left"
              onClick={() => onOpenChange(false)}
              isExpanded={true}
            />
          )}
        </header>

        <div className="shrink-0 px-4 pt-2">
          <SeriesListModeTabs
            isCrossThemeOpen={list.isCrossThemeOpen}
            seriesOnMapCount={list.seriesOnMap.length}
            crossThemeCount={list.crossThemeSeries.length}
            onCrossThemeOpenChange={onCrossThemeOpenChange}
          />
        </div>

        <SeriesPanelTagFilterRow {...list} />
        <SeriesPanelBody {...list} onSelect={onSelect} />
      </CollapsiblePanel>
    </div>
  );
}
