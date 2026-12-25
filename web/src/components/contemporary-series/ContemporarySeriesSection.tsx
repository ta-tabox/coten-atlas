"use client";

/**
 * 選択中のシリーズの期間の年表に同じ時代のシリーズを並べ、無ければ年表の下に前後で最も近いシリーズのカードを描く部品を置く。
 * どのシリーズが同じ時代か、前後で最も近いかは求めず、`getSeriesDetailValues` が求めた値を受け取る。
 */

import { useState } from "react";
import AdjacentSeriesCard from "@/components/contemporary-series/AdjacentSeriesCard";
import ContemporarySeriesList from "@/components/contemporary-series/ContemporarySeriesList";
import SeriesOrderToggle from "@/components/contemporary-series/SeriesOrderToggle";
import ZoomedEraSlider from "@/components/contemporary-series/ZoomedEraSlider";
import SeriesDeselectButton from "@/components/series/SeriesDeselectButton";
import type { EraScale } from "@/lib/era/scale";
import type { ContemporarySeriesValues } from "@/lib/map/contemporary-series";
import type { SeriesTimeRange, TimedSeries } from "@/lib/schema/series";

type ContemporarySeriesSectionProps = ContemporarySeriesValues &
  EraScale & {
    selectedSeries: TimedSeries;
    onSelect: (seriesId: string) => void;
    /**
     * 選択中のシリーズのカードに置く × のボタンの処理で、置かなければ null。
     * 押下を受けたら true、前の押下を待っていて受けなければ false を返す。
     */
    onDeselect: (() => boolean) | null;
    /** スクロールしても、選択中のシリーズのカードを上端に留めるか。 */
    isSelectedCardSticky: boolean;
  };

/**
 * `contemporarySeries` の全件を、ズームした era スライダーの年表の中に、選択中のシリーズに続けて並べ、年表の上に並べる順のトグルを出す。
 * `contemporarySeries` が空なら、年表の下に、無いことを知らせる文と `adjacentSeries` の前後 2 枚のカードを出す。
 */
export default function ContemporarySeriesSection({
  selectedSeries,
  contemporarySeries,
  adjacentSeries: { before, after },
  eras,
  presentEnd,
  onSelect,
  onDeselect,
  isSelectedCardSticky,
}: ContemporarySeriesSectionProps) {
  const [hovered, setHovered] = useState<{
    selectedSeriesId: string;
    range: SeriesTimeRange | null;
  } | null>(null);
  const [isByStartYear, setIsByStartYear] = useState(false);
  const { start, end } = selectedSeries.timeRange;

  // 行を押して選択が移ると、マウスを載せていた行が離れた知らせの無いまま消えるので、前の選択で載せた行の期間は使わない。
  const hoveredRange =
    hovered?.selectedSeriesId === selectedSeries.id ? hovered.range : null;

  return (
    <div className="flex flex-col gap-2.5 pt-3 pb-1">
      {/* 帯・台形・目盛り・選択中のシリーズの横棒が縦に途切れずつながるよう、トグルは年表の中に入れない。 */}
      {contemporarySeries.length > 0 && (
        <div className="-mb-0.5 flex justify-end">
          <SeriesOrderToggle
            isByStartYear={isByStartYear}
            onChange={setIsByStartYear}
          />
        </div>
      )}

      <ZoomedEraSlider
        eras={eras}
        presentEnd={presentEnd}
        selectedSeries={selectedSeries}
        hoveredRange={hoveredRange}
        isSelectedCardSticky={isSelectedCardSticky}
        selectedAction={
          onDeselect !== null && (
            <SeriesDeselectButton
              onDeselect={onDeselect}
              className="size-7 border border-selected-rule bg-paper hover:border-selected"
            />
          )
        }
      >
        {contemporarySeries.length > 0 && (
          // 別のシリーズへ移ったときは並び替えでないので、行を前の位置から滑らせずに描き直す。
          <ContemporarySeriesList
            key={selectedSeries.id}
            contemporarySeries={contemporarySeries}
            isByStartYear={isByStartYear}
            frame={selectedSeries.timeRange}
            onSelect={onSelect}
            onHoverChange={(range) =>
              setHovered({ selectedSeriesId: selectedSeries.id, range })
            }
          />
        )}
      </ZoomedEraSlider>

      {contemporarySeries.length === 0 && (
        <div data-appear-on-select>
          <p className="mb-2 text-[0.9rem] text-ink-muted">
            同じ時代のシリーズはありません。
          </p>
          <div className="grid grid-cols-2 gap-2">
            <AdjacentSeriesCard
              heading="前の時代"
              adjacent={
                before && {
                  series: before,
                  distance: `${start - before.timeRange.end}年前`,
                }
              }
              onSelect={onSelect}
            />
            <AdjacentSeriesCard
              heading="後の時代"
              adjacent={
                after && {
                  series: after,
                  distance: `${after.timeRange.start - end}年後`,
                }
              }
              onSelect={onSelect}
            />
          </div>
        </div>
      )}
    </div>
  );
}
