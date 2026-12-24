"use client";

/**
 * シリーズの一覧パネルを、区画を切り替えるタブと、タグの絞り込みと、地図に出ているシリーズか横断テーマのシリーズの区画か同じ時代のシリーズの年表で表示し、シリーズの押下を選択として、タグの押下を絞り込みとして返す。
 *
 * 選択も絞り込みも保持しない。
 * 選択中のシリーズと絞り込みに使うタグは props で受け取り、押されたシリーズの id は `onSelect`、選び直したタグは `onSelectedTagsChange`、押されたタブのモードは `onCrossThemeOpenChange` で返す。
 * どのシリーズを区画に入れるかは `@/lib/map/series-panel` が決める。
 */

import { type ComponentProps, useId, useState } from "react";
import { useClosingMotion } from "@/components/motion/use-closing-motion";
import { useHeightMotion } from "@/components/motion/use-height-motion";
import { useReorderMotion } from "@/components/motion/use-reorder-motion";
import type { SeriesListValues } from "@/components/screen/layout-values";
import ContemporarySeriesPanelBody from "@/components/series-panel/ContemporarySeriesPanelBody";
import SeriesListModeTabs from "@/components/series-panel/SeriesListModeTabs";
import SeriesPanelBody from "@/components/series-panel/SeriesPanelBody";
import SeriesPanelTagFilterSwitch from "@/components/series-panel/SeriesPanelTagFilterSwitch";
import CollapseButton from "@/components/shared/CollapseButton";

type SeriesPanelProps = SeriesListValues & {
  /** 一覧の代わりに出す同じ時代のシリーズの年表の値で、一覧を出すなら null。 */
  contemporary: Omit<
    ComponentProps<typeof ContemporarySeriesPanelBody>,
    "onSelect"
  > | null;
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

/**
 * 区画を切り替えるタブとタグの絞り込みと区画を並べた一覧パネルを表示する。
 * `contemporary` が null でなければ、区画の代わりに同じ時代のシリーズの年表を出し、一覧の行と同じ現れる動きで替える。
 * 閉じている間は、一覧の代わりに開くボタンだけを出す。
 * 区画やタグを切り替えて中身の高さが変わると、パネルの高さも合わせて動かす。
 * 開閉を操作した後は、一覧が左上の角から広がって現れ、閉じるときに同じ角へ縮んで消えてから閉じる。
 */
export default function SeriesPanel({
  contemporary,
  onCrossThemeOpenChange,
  isOpen,
  onOpenChange,
  isCollapsible,
  onSelect,
  ...list
}: SeriesPanelProps) {
  const titleId = useId();
  const panelRef = useHeightMotion<HTMLElement>();
  const bodyFrameRef = useReorderMotion<HTMLDivElement>();
  // 年表の中で別のシリーズへ選択を移したときも、スクロールの位置を引き継がずに描き直す。
  const bodyKey = contemporary?.selectedSeries.id ?? "list";
  // ページを開いた直後は動かさず、開閉を操作した後だけ出る動きを付ける。
  const [hasToggled, setHasToggled] = useState(false);
  const { isClosing, close, finishClosing } = useClosingMotion(() => {
    setHasToggled(true);
    onOpenChange(false);
  });
  const panelEnterMotion = hasToggled ? "animate-sheet-expand" : "";
  const buttonEnterMotion = hasToggled ? "animate-panel-in" : "";

  return (
    <div data-series-panel className="flex min-h-0 flex-col font-body text-ink">
      {/* 枠は一覧と開くボタンがそれぞれ持ち、開閉を操作した後は表示が切り替わるたびに、一覧は左上の角から広がり、開くボタンは薄い色から現れる。 */}
      <aside
        ref={panelRef}
        aria-labelledby={titleId}
        hidden={!isOpen}
        onAnimationEnd={finishClosing}
        className={`min-h-0 w-[22rem] max-w-full origin-top-left flex-col overflow-hidden rounded-box border border-rule bg-paper py-3 leading-[1.6] shadow-sm motion-reduce:animate-none ${isOpen ? "flex" : "hidden"} ${isClosing ? "animate-sheet-collapse" : panelEnterMotion}`}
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
              onClick={close}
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

        <SeriesPanelTagFilterSwitch {...list} />
        <div ref={bodyFrameRef} className="flex min-h-0 flex-col">
          <div
            key={bodyKey}
            data-reorder-key={bodyKey}
            className="flex min-h-0 flex-col"
          >
            {contemporary === null ? (
              <SeriesPanelBody {...list} onSelect={onSelect} />
            ) : (
              <ContemporarySeriesPanelBody
                {...contemporary}
                onSelect={onSelect}
              />
            )}
          </div>
        </div>
      </aside>
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setHasToggled(true);
            onOpenChange(true);
          }}
          aria-expanded={false}
          className={`origin-top-left cursor-pointer rounded-box border border-rule bg-paper px-4 py-2 text-left text-[0.9rem] font-bold shadow-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point motion-reduce:animate-none ${buttonEnterMotion}`}
        >
          シリーズ一覧を開く
        </button>
      )}
    </div>
  );
}
