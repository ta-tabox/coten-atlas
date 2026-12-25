"use client";

/**
 * 選択中のシリーズの期間を、全期間の帯の上の位置と、その期間を横幅いっぱいに広げた年表の二段で描く部品を置く。
 * 時代を選ぶ操作は受けず、受けるスライダーは `EraSlider` が持つ。
 * 期間の重なるシリーズの行は持たず、使う側が `children` で渡す。
 */

import { type ReactNode, useRef } from "react";
import TimelineGrid from "@/components/contemporary-series/TimelineGrid";
import { useStuckBar } from "@/components/contemporary-series/use-stuck-bar";
import CrossFade from "@/components/motion/CrossFade";
import type { EraScale } from "@/lib/era/scale";
import { getWindowPositions } from "@/lib/era/window";
import { formatYearWithoutUnit } from "@/lib/format";
import { listYearTicks } from "@/lib/map/timeline-bar";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ZoomedEraSliderProps = EraScale & {
  selectedSeries: TimedSeries;
  /** 下段に、選択中のシリーズの上端から縦の帯で示す期間で、示さなければ null。 */
  hoveredRange: SeriesTimeRange | null;
  /**
   * スクロールしても、選択中のシリーズのカードを上端に留めるか。
   * false なら、カードの上端の横棒だけを留める。
   */
  isSelectedCardSticky: boolean;
  /** 下段の選択中のシリーズの右端に置く操作。 */
  selectedAction: ReactNode;
  /**
   * 下段の選択中のシリーズの下に並べる中身。
   * 年の縦線がすき間に見え、横棒を目盛りと揃えられるよう、下段の横幅いっぱいに置く。
   */
  children: ReactNode;
};

/**
 * 上段に `eras` の細い帯と `selectedSeries` の期間を、下段に年の目盛りと `selectedSeries` の横棒と `children` を描き、上段の期間から下段の両端へ台形を広げる。
 * スクロールすると、上段と台形と目盛りが上端に留まり、その下に `selectedSeries` のカードか横棒が留まる。
 * `selectedSeries` が変わると、上段の期間と台形を今の位置まで滑らせ、年の目盛りと縦線を重ねて入れ替える。
 * 留まる位置は、使う側が CSS の変数 `--sticky-top` で決め、無ければスクロールの枠の上端になる。
 */
export default function ZoomedEraSlider({
  eras,
  presentEnd,
  selectedSeries,
  hoveredRange,
  isSelectedCardSticky,
  selectedAction,
  children,
}: ZoomedEraSliderProps) {
  const plotRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const stickyCardRef = useRef<HTMLDivElement>(null);

  useStuckBar({
    plotRef,
    barRef,
    cardRef,
    coverRef: isSelectedCardSticky ? stickyCardRef : barRef,
    selectedSeriesId: selectedSeries.id,
  });

  const frame = selectedSeries.timeRange;
  const { start, end } = getWindowPositions({
    window: frame,
    eras,
    presentEnd,
  });
  const startPercent = start * 100;
  const endPercent = end * 100;
  const ticks = listYearTicks(frame);
  const grid = { ticks, frame, hoveredRange };

  const selectedCard = (
    <>
      {/* 上端に留められるよう、横棒をカードの外に置き、下の余白を負にしてカードの上端に重ねる。 */}
      <div
        ref={barRef}
        aria-hidden="true"
        data-selected-bar
        className="group/bar sticky top-[calc(var(--sticky-top,0rem)+var(--timeline-head-height))] z-3 -mb-3 h-1 overflow-hidden"
      >
        {/* 角の丸みがカードの角と揃うよう、横棒より高い要素の上端だけを見せる。 */}
        <div className="h-2 rounded-t-lg bg-selected transition-[border-radius] duration-200 ease-out group-data-stuck/bar:rounded-t-none motion-reduce:transition-none" />
      </div>
      {/* 選択中のシリーズは押せないので、押せる行と違う地の色の枠に入れる。 */}
      <div
        ref={cardRef}
        data-selected-card
        // 横棒だけが留まって角の丸みが取れるのと同時に、隠れ始めた行と同じ薄さにする。
        className="relative flex transition-opacity duration-140 data-clipping:opacity-18 motion-reduce:transition-none items-center gap-2 rounded-lg border border-selected-rule bg-selected-fill pt-2 pr-1.5 pb-1 pl-3.5 text-[0.9rem] leading-6 font-bold text-heading"
      >
        <span data-appear-on-select className="min-w-0 grow truncate py-0.5">
          {selectedSeries.title}
        </span>
        {selectedAction}
      </div>
    </>
  );

  return (
    <div
      data-testid="zoomed-era-slider"
      // 窓の帯は、祖先の `data-locked` を見て選択の色になる。
      data-locked="true"
      // `--timeline-head-height` は上端に留まる帯・台形・目盛りの高さの合計で、`--timeline-row-top` は留まる要素の下に行を見せられる位置になる。
      className={`font-body text-ink [--timeline-head-height:3.75rem] ${isSelectedCardSticky ? "[--timeline-row-top:6.75rem]" : "[--timeline-row-top:4.25rem]"}`}
    >
      {/* 選択中の期間は詳細の見出しの年代が文字で出すので、帯と台形と目盛りはスクリーンリーダーに読ませない。
          留まったときに帯が枠の上端に貼り付かないよう、上に余白を持ち、留まらない間はその分だけ上へ詰める。 */}
      <div
        aria-hidden="true"
        data-testid="zoomed-era-head"
        className="sticky top-(--sticky-top,0rem) z-3 -mt-1.5 bg-paper pt-1.5"
      >
        <div className="relative h-5 overflow-hidden rounded-t-md border border-rule">
          <div className="absolute inset-0">
            {eras.map((era, index) => (
              <div
                key={era.id}
                style={{
                  left: `${(index / eras.length) * 100}%`,
                  width: `${100 / eras.length}%`,
                }}
                className="absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-rule bg-fill-subtle px-0.5 text-[0.625rem] whitespace-nowrap text-ink-muted/75 last:border-r-0"
              >
                {era.label}
              </div>
            ))}
          </div>
          <div
            data-testid="zoomed-era-window"
            style={{
              left: `${startPercent}%`,
              width: `${endPercent - startPercent}%`,
            }}
            className="era-slider-window absolute inset-y-0 transition-[left,width] duration-400 ease-in-out motion-reduce:transition-none"
          />
        </div>

        {/* SVG の多角形の頂点は CSS で動かせないので、切り抜きの形で台形を描く。 */}
        <div
          style={{
            clipPath: `polygon(${startPercent}% 0%, ${endPercent}% 0%, 100% 100%, 0% 100%)`,
          }}
          className="h-3 bg-selected-range transition-[clip-path] duration-400 ease-in-out motion-reduce:transition-none"
        />
        <div
          data-testid="zoomed-era-years"
          className="relative h-5.5 text-[0.625rem] text-ink-muted tabular-nums"
        >
          <CrossFade
            swapKey={`${frame.start}-${frame.end}`}
            className="flex items-center justify-between"
          >
            <span>{formatYearWithoutUnit(frame.start)}</span>
            {ticks.map(({ year, left }) => (
              <span
                key={year}
                style={{ left: `${left * 100}%` }}
                className="absolute -translate-x-1/2"
              >
                {formatYearWithoutUnit(year)}
              </span>
            ))}
            {frame.end !== frame.start && (
              <span>{formatYearWithoutUnit(frame.end)}</span>
            )}
          </CrossFade>
        </div>
      </div>

      <div
        ref={plotRef}
        className={`relative flex flex-col gap-2 ${isSelectedCardSticky ? "" : "pt-0.5"}`}
      >
        <TimelineGrid {...grid} />
        {isSelectedCardSticky ? (
          // 下を通る行がカードの角や透けた地から見えないよう、不透明な地を敷き、隠れた縦線と帯を描き直す。
          <div
            ref={stickyCardRef}
            className="sticky top-[calc(var(--sticky-top,0rem)+var(--timeline-head-height))] z-2 -mb-1 flex flex-col gap-2 bg-paper pt-0.5 pb-1"
          >
            <TimelineGrid {...grid} />
            {selectedCard}
          </div>
        ) : (
          selectedCard
        )}
        {children}
      </div>
    </div>
  );
}
