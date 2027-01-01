/**
 * 全期間の帯の上に選択中のシリーズの期間を示し、その期間から横幅いっぱいへ台形を広げ、下に年の目盛りを並べる部品を置く。
 * 上端に留める位置は持たず、使う側が囲みに指定する。
 * 高さを変えるときは、留める位置の計算に使う `ZoomedEraSlider` の `--timeline-head-height` も直す。
 */

import CrossFade from "@/components/motion/presence/CrossFade";
import type { EraScale } from "@/lib/era/scale";
import { getWindowPositions } from "@/lib/era/window";
import {
  formatRangeEndWithoutUnit,
  formatYearWithoutUnit,
  isSingleYearRange,
} from "@/lib/format";
import type { TimedSeries } from "@/lib/schema/series";
import { listYearTicks } from "@/lib/series/timeline-bar";

type ZoomedEraHeadProps = EraScale & {
  selectedSeries: TimedSeries;
};

/**
 * `eras` の細い帯に `selectedSeries` の期間を重ね、台形と、期間の両端の年と間の年を描く。
 * `selectedSeries` が変わると、期間と台形を今の位置まで滑らせ、年を前後で重ねて入れ替える。
 */
export default function ZoomedEraHead({
  eras,
  presentEnd,
  selectedSeries,
}: ZoomedEraHeadProps) {
  const frame = selectedSeries.timeRange;
  const { start, end } = getWindowPositions({
    window: frame,
    eras,
    presentEnd,
  });
  const startPercent = start * 100;
  const endPercent = end * 100;

  return (
    <>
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
          className="era-slider-window absolute inset-y-0 transition-[left,width] duration-(--duration-reorder) ease-in-out motion-reduce:transition-none"
        />
      </div>

      {/* SVG の多角形の頂点は CSS で動かせないので、切り抜きの形で台形を描く。 */}
      <div
        style={{
          clipPath: `polygon(${startPercent}% 0%, ${endPercent}% 0%, 100% 100%, 0% 100%)`,
        }}
        className="h-3 bg-selected-range transition-[clip-path] duration-(--duration-reorder) ease-in-out motion-reduce:transition-none"
      />
      <div
        data-testid="zoomed-era-years"
        className="relative h-5.5 text-[0.625rem] text-ink-muted tabular-nums"
      >
        <CrossFade
          swapKey={selectedSeries.id}
          className="flex items-center justify-between"
        >
          <span>{formatYearWithoutUnit(frame.start)}</span>
          {listYearTicks(frame).map(({ year, left }) => (
            <span
              key={year}
              style={{ left: `${left * 100}%` }}
              className="absolute -translate-x-1/2"
            >
              {formatYearWithoutUnit(year)}
            </span>
          ))}
          {!isSingleYearRange(frame) && (
            <span>{formatRangeEndWithoutUnit(frame)}</span>
          )}
        </CrossFade>
      </div>
    </>
  );
}
