/**
 * 選択中のシリーズの期間を、全期間の帯の上の位置と、その期間を横幅いっぱいに広げた年表の二段で描く部品を置く。
 * 時代を選ぶ操作は受けず、受けるスライダーは `EraSlider` が持つ。
 * 期間の重なるシリーズの選び方は持たず、並べるシリーズを `zoomedSeries` で受け取る。
 */

import TimelineBar from "@/components/contemporary-series/TimelineBar";
import EraSliderPositionLabel from "@/components/era-slider/EraSliderPositionLabel";
import LockIcon from "@/components/icons/LockIcon";
import type { EraSliderValues } from "@/components/screen/layout-values";
import { getWindowPositions } from "@/lib/era/window";
import { formatYearWithoutUnit } from "@/lib/format";
import { listYearTicks } from "@/lib/map/timeline-bar";
import type { TimedSeries } from "@/lib/schema/series";

type ZoomedEraSliderProps = Pick<EraSliderValues, "eras" | "presentEnd"> & {
  selectedSeries: TimedSeries;
  /** 下段の選択中のシリーズの下に、渡された順に並べるシリーズ。 */
  zoomedSeries: readonly TimedSeries[];
};

/**
 * 上段に `eras` の細い帯と `selectedSeries` の期間を、下段に年の目盛りと `selectedSeries`・`zoomedSeries` の横棒を描き、上段の期間から下段の両端へ台形を広げる。
 * 見出しの右の鍵のアイコンで、固定していて操作を受けないと示す。
 */
export default function ZoomedEraSlider({
  eras,
  presentEnd,
  selectedSeries,
  zoomedSeries,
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
      // era のセルと窓の帯は、祖先の `data-locked` を見て灰色と選択の色になる。
      data-locked="true"
      className="font-body text-ink"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <EraSliderPositionLabel />
        <LockIcon className="size-3.5 flex-none text-ink-muted" />
        <span className="sr-only">選択中のシリーズの期間に固定しています</span>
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
                className="era-slider-cell"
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
          className="block h-4 w-full fill-selected/15"
        >
          <polygon points={`${startPercent},0 ${endPercent},0 100,10 0,10`} />
        </svg>
      </div>

      <div className="rounded-b-md bg-rule/40 pb-1.5">
        <div
          aria-hidden="true"
          data-testid="zoomed-era-years"
          className="relative flex h-5 items-center justify-between px-1 text-[0.625rem] text-ink-muted tabular-nums"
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

        <div className="relative">
          {ticks.map(({ year, left }) => (
            <div
              key={year}
              aria-hidden="true"
              style={{ left: `${left * 100}%` }}
              className="absolute inset-y-0 w-px bg-ink-muted/30"
            />
          ))}
          <ul
            aria-label="選択中のシリーズと、重なりの大きいシリーズ"
            className="flex flex-col gap-1"
          >
            {[selectedSeries, ...zoomedSeries].map((series) => (
              <li key={series.id}>
                <TimelineBar
                  series={series}
                  frame={frame}
                  isSelected={series.id === selectedSeries.id}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
