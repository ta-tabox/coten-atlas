/**
 * 選択中のシリーズの期間を、全期間の帯の上の位置と、その期間を横幅いっぱいに広げた年表の二段で描く部品を置く。
 * 時代を選ぶ操作は受けず、受けるスライダーは `EraSlider` が持つ。
 * 期間の重なるシリーズの行は持たず、使う側が `children` で渡す。
 */

import type { ReactNode } from "react";
import TimelineBar from "@/components/contemporary-series/TimelineBar";
import EraSliderPositionLabel from "@/components/era-slider/EraSliderPositionLabel";
import type { EraSliderValues } from "@/components/screen/layout-values";
import { getWindowPositions } from "@/lib/era/window";
import { formatYearWithoutUnit } from "@/lib/format";
import { listYearTicks } from "@/lib/map/timeline-bar";
import type { TimedSeries } from "@/lib/schema/series";

type ZoomedEraSliderProps = Pick<EraSliderValues, "eras" | "presentEnd"> & {
  selectedSeries: TimedSeries;
  /**
   * 下段の選択中のシリーズの下に並べる中身。
   * 年の縦線がすき間に見え、横棒を目盛りと揃えられるよう、下段の横幅いっぱいに置く。
   */
  children: ReactNode;
};

/**
 * 上段に `eras` の細い帯と `selectedSeries` の期間を、下段に年の目盛りと `selectedSeries` の横棒と `children` を描き、上段の期間から下段の両端へ台形を広げる。
 */
export default function ZoomedEraSlider({
  eras,
  presentEnd,
  selectedSeries,
  children,
}: ZoomedEraSliderProps) {
  const frame = selectedSeries.timeRange;
  const { start, end } = getWindowPositions({
    window: frame,
    eras,
    presentEnd,
  });
  const startPercent = start * 100;
  const endPercent = end * 100;
  const ticks = listYearTicks(frame);

  return (
    <div
      data-testid="zoomed-era-slider"
      // 窓の帯と見出しの見本は、祖先の `data-locked` を見て選択の色になる。
      data-locked="true"
      className="font-body text-ink"
    >
      <div className="mb-1.5">
        <EraSliderPositionLabel />
      </div>

      {/* 選択中の期間は詳細の見出しの年代が文字で出すので、帯と台形と目盛りはスクリーンリーダーに読ませない。 */}
      <div aria-hidden="true">
        <div className="relative h-5 overflow-hidden rounded-t-md border border-rule">
          <div className="absolute inset-0">
            {eras.map((era, index) => (
              <div
                key={era.id}
                style={{
                  left: `${(index / eras.length) * 100}%`,
                  width: `${100 / eras.length}%`,
                }}
                className="absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-rule bg-ink/1.5 px-0.5 text-[0.625rem] whitespace-nowrap text-ink-muted/75 last:border-r-0"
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
            className="era-slider-window absolute inset-y-0"
          />
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          className="block h-3 w-full fill-selected/12"
        >
          <polygon points={`${startPercent},0 ${endPercent},0 100,10 0,10`} />
        </svg>
      </div>

      {/* 広い面に `bg-fill` を置くと、中の白い行と横棒より地が目立つので、`bg-fill` より薄くする。 */}
      <div className="rounded-b-lg border border-t-0 border-rule bg-ink/1.5 px-2 pb-2">
        <div
          aria-hidden="true"
          data-testid="zoomed-era-years"
          className="relative flex h-5.5 items-center justify-between text-[0.625rem] text-ink-muted tabular-nums"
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
        </div>

        <div className="relative flex flex-col gap-2">
          {ticks.map(({ year, left }) => (
            <div
              key={year}
              aria-hidden="true"
              style={{ left: `${left * 100}%` }}
              className="absolute inset-y-0 w-px bg-rule"
            />
          ))}
          {/* 選択中のシリーズは押せないので、押せる行と違う地の色の枠に入れる。 */}
          <div
            data-selected-timeline
            className="relative overflow-hidden rounded-lg border border-selected/28 bg-selected/5"
          >
            {/* 横棒の両端を目盛りと揃えるため、枠の線の分だけ左右へ広げる。 */}
            <div className="-mx-px">
              <TimelineBar
                series={selectedSeries}
                frame={frame}
                isSelected={true}
              />
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
