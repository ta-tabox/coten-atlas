/**
 * 上端に横棒の付いた選択中のシリーズのカードを描く部品を置く。
 * 横棒とカードの重なりを測ることは持たず、`useStuckBar` が `barRef` と `cardRef` を通して測る。
 */

import type { RefObject } from "react";
import SelectedSeriesDeselectButton from "@/components/contemporary-series/SelectedSeriesDeselectButton";

type SelectedSeriesCardProps = {
  title: string;
  /**
   * カードを押したときに選択を外す処理で、押せないカードにするなら null。
   * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
   */
  onDeselect: (() => boolean) | null;
  barRef: RefObject<HTMLDivElement | null>;
  cardRef: RefObject<HTMLDivElement | null>;
};

/**
 * `title` のカードと、その上端に重ねる横棒を描き、`onDeselect` があればカードの全体を、選択を外すボタンにする。
 * カードと別に上端へ留められるよう、横棒とカードを囲まずに並べて返す。
 */
export default function SelectedSeriesCard({
  title,
  onDeselect,
  barRef,
  cardRef,
}: SelectedSeriesCardProps) {
  const seriesTitle = (
    <span data-appear-on-select className="min-w-0 grow truncate py-0.5">
      {title}
    </span>
  );

  return (
    <>
      {/* カードが隠れた後も上端に留められるよう、横棒はカードと別の要素にする。 */}
      <div
        ref={barRef}
        aria-hidden="true"
        data-selected-bar
        className="group/bar sticky top-[calc(var(--sticky-top,0rem)+var(--timeline-head-height))] z-3 -mb-3 h-1 overflow-hidden"
      >
        {/* 角の丸みがカードの角と揃うよう、横棒より高い要素の上端だけを見せる。 */}
        <div className="h-2 rounded-t-lg bg-selected transition-[border-radius] duration-200 ease-out group-data-stuck/bar:rounded-t-none motion-reduce:transition-none" />
      </div>
      {/* 押すとそのシリーズを選ぶ行と見分けられるよう、行と違う地の色の枠に入れる。 */}
      <div
        ref={cardRef}
        data-selected-card
        // 横棒だけが留まって角の丸みが取れるのと同時に、隠れ始めた行と同じ薄さにする。
        className="relative timeline-clip-fade rounded-lg border border-selected-rule bg-selected-fill text-[0.9rem] leading-6 font-bold text-heading"
      >
        {onDeselect === null ? (
          <div className="flex pt-2 pr-1.5 pb-1 pl-3.5">{seriesTitle}</div>
        ) : (
          <SelectedSeriesDeselectButton onDeselect={onDeselect}>
            {seriesTitle}
          </SelectedSeriesDeselectButton>
        )}
      </div>
    </>
  );
}
