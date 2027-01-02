"use client";

/**
 * シリーズの一覧パネルを、区画を切り替えるタブと、タグの絞り込みと、地図に出ているシリーズか横断テーマのシリーズの区画か同じ時代のシリーズの年表で表示し、シリーズの押下を選択として、タグの押下を絞り込みとして返す。
 *
 * 選択も絞り込みも保持しない。
 * 選択中のシリーズと絞り込みに使うタグは props で受け取り、押されたシリーズの id は `onSelect`、選び直したタグは `onSelectedTagsChange`、押されたタブのモードは `onCrossThemeOpenChange` で返す。
 * どのシリーズを区画に入れるかは `@/lib/series/series-panel` が決める。
 */

import { useId } from "react";
import CollapseButton from "@/components/button/CollapseButton";
import CollapsiblePanel from "@/components/panel/CollapsiblePanel";
import type {
  SeriesHighlight,
  SeriesListValues,
} from "@/components/screen/layout-values";
import ContemporarySeriesPanelBody from "@/components/series-panel/ContemporarySeriesPanelBody";
import SeriesListModeSwitch from "@/components/series-panel/SeriesListModeSwitch";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesPanelTagFilterSwitch from "@/components/series-panel/SeriesPanelTagFilterSwitch";
import { usePanelBodyMotion } from "@/components/series-panel/use-panel-body-motion";
import type { ContemporaryTimelineValues } from "@/lib/series/contemporary-series";

type SeriesPanelProps = SeriesListValues & {
  /** 一覧の代わりに出す同じ時代のシリーズの年表の値で、一覧を出すなら null。 */
  contemporary:
    | (ContemporaryTimelineValues & { highlight: SeriesHighlight })
    | null;
  onSelect: (seriesId: string) => void;
  /**
   * 年表の選択中のシリーズのカードを押したときに選択を外す処理。
   * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
   */
  onDeselect: () => boolean;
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

/**
 * 区画を切り替えるタブとタグの絞り込みと区画を、左の端へ閉じるパネルに並べて描く。
 * `contemporary` が null でなければ、区画の代わりに同じ時代のシリーズの年表を出し、押した行を年表の選択中のシリーズの位置まで滑らせて替える。
 */
export default function SeriesPanel({
  contemporary,
  onCrossThemeOpenChange,
  isOpen,
  onOpenChange,
  isCollapsible,
  onSelect,
  onDeselect,
  ...list
}: SeriesPanelProps) {
  const titleId = useId();
  const { frameRef, onClickCapture } = usePanelBodyMotion(
    contemporary?.selectedSeries.id ?? null,
  );

  return (
    <div data-series-panel className="flex min-h-0 flex-col">
      {/* 右の詳細カードと同じ幅で、並べて 26rem ずつ取れない狭い画面では、両端と間の余白（1rem ずつ）を除いた幅を半分ずつ使う。 */}
      <CollapsiblePanel
        isOpen={isOpen}
        onOpen={() => onOpenChange(true)}
        openLabel="シリーズ一覧を開く"
        side="left"
        labelledBy={titleId}
        className="w-[min(26rem,calc((100vw-3rem)/2))] py-3 leading-[1.6]"
      >
        <header className="flex items-center gap-3 px-frame-inset">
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

        <div className="shrink-0 px-frame-inset py-2">
          <SeriesListModeSwitch
            isCrossThemeOpen={list.isCrossThemeOpen}
            seriesOnMapCount={list.seriesOnMap.length}
            crossThemeCount={list.crossThemeSeries.length}
            onCrossThemeOpenChange={onCrossThemeOpenChange}
          />
        </div>

        <SeriesPanelTagFilterSwitch {...list} />
        <div
          ref={frameRef}
          onClickCapture={onClickCapture}
          className="flex min-h-0 flex-col"
        >
          {contemporary === null ? (
            <SeriesPanelBody {...list} onSelect={onSelect} />
          ) : (
            <ContemporarySeriesPanelBody
              {...contemporary}
              onSelect={onSelect}
              onDeselect={onDeselect}
            />
          )}
        </div>
      </CollapsiblePanel>
    </div>
  );
}
