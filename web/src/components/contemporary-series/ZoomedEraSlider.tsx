"use client";

/**
 * 選択中のシリーズの期間を、全期間の帯の上の位置と、その期間を横幅いっぱいに広げた年表の二段で描く部品を置く。
 * 時代を選ぶ操作は受けず、受けるスライダーは `EraSlider` が持つ。
 * 期間の重なるシリーズの行は持たず、使う側が `children` で渡す。
 */

import { type ReactNode, useRef } from "react";
import SelectedSeriesCard from "@/components/contemporary-series/SelectedSeriesCard";
import TimelineGrid from "@/components/contemporary-series/TimelineGrid";
import { useStuckBar } from "@/components/contemporary-series/use-stuck-bar";
import ZoomedEraHead from "@/components/contemporary-series/ZoomedEraHead";
import type { EraScale } from "@/lib/era/scale";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ZoomedEraSliderProps = EraScale & {
  selectedSeries: TimedSeries;
  /** 下段に、選択中のシリーズの上端から縦の帯で示す期間で、示さなければ null。 */
  highlightedRange: SeriesTimeRange | null;
  /**
   * スクロールしても、選択中のシリーズのカードを上端に留めるか。
   * false なら、カードの上端の横棒だけを留める。
   */
  isSelectedCardSticky: boolean;
  /** 下段の選択中のシリーズのカードを押したときに選択を外す処理で、押せないカードにするなら null。 */
  onDeselect: (() => boolean) | null;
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
  highlightedRange,
  isSelectedCardSticky,
  onDeselect,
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

  const grid = (
    <TimelineGrid
      selectedSeries={selectedSeries}
      highlightedRange={highlightedRange}
    />
  );
  const selectedCard = (
    <SelectedSeriesCard
      title={selectedSeries.title}
      onDeselect={onDeselect}
      barRef={barRef}
      cardRef={cardRef}
    />
  );

  return (
    <div
      data-testid="zoomed-era-slider"
      // 窓の帯は、祖先の `data-locked` を見て選択の色になる。
      data-locked="true"
      // `--timeline-head-height` は上端に留まる帯・台形・目盛りの高さの合計で、`--timeline-row-top` は、それに、留まるカードか横棒の高さと余白を足した、行を隠さずに見せられる位置になる。
      className={`font-body text-ink [--timeline-head-height:3.75rem] ${isSelectedCardSticky ? "[--timeline-row-top:calc(var(--timeline-head-height)+3rem)]" : "[--timeline-row-top:calc(var(--timeline-head-height)+0.5rem)]"}`}
    >
      {/* 選択中の期間は詳細の見出しの年代が文字で出すので、帯と台形と目盛りはスクリーンリーダーに読ませない。
          留まったときに帯が枠の上端に貼り付かないよう、上に余白を持ち、留まらない間はその分だけ上へ詰める。 */}
      <div
        aria-hidden="true"
        data-testid="zoomed-era-head"
        className="sticky top-(--sticky-top,0rem) z-3 -mt-1.5 bg-paper pt-1.5 sticky-gap-cover"
      >
        <ZoomedEraHead
          eras={eras}
          presentEnd={presentEnd}
          selectedSeries={selectedSeries}
        />
      </div>

      <div
        ref={plotRef}
        className={`relative flex flex-col gap-2 ${isSelectedCardSticky ? "" : "pt-0.5"}`}
      >
        {grid}
        {isSelectedCardSticky ? (
          // 下を通る行がカードの角や透けた地から見えないよう、不透明な地を敷き、隠れた縦線と帯を描き直す。
          <div
            ref={stickyCardRef}
            className="sticky top-[calc(var(--sticky-top,0rem)+var(--timeline-head-height))] z-2 -mb-1 flex flex-col gap-2 bg-paper pt-0.5 pb-1"
          >
            {grid}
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
