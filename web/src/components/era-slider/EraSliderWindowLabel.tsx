/**
 * era スライダーの見出しに、スライダーが描く窓の年の範囲を文字で描く部品を置く。
 * 年の範囲を求めるのは持たず、`EraSlider` が渡す。
 */

type EraSliderWindowLabelProps = {
  /** 窓の年の範囲を表示用に整えた文字。 */
  years: string;
  /**
   * 年の範囲の前に、トラックの上の帯と同じ形の見本と「表示中」を置くか。
   * 選択中のシリーズを示すチップが年の範囲の意味を示すときは false にする。
   */
  hasLegend: boolean;
};

/** `hasLegend` が true なら帯の見本と「表示中」を、続けて年の範囲（`years`）を、文字の下端を揃えて並べる。 */
export default function EraSliderWindowLabel({
  years,
  hasLegend,
}: EraSliderWindowLabelProps) {
  return (
    <div className="flex shrink-0 items-baseline gap-1.5">
      {hasLegend && (
        <>
          {/* 右の年の範囲が、トラックの上の帯で示す範囲であることを、帯と同じ形の見本で結ぶ。 */}
          <span
            aria-hidden="true"
            className="era-slider-window h-2.75 w-3 shrink-0 self-center rounded-xs"
          />
          <span className="text-[0.75rem] whitespace-nowrap text-ink-muted">
            表示中
          </span>
        </>
      )}
      {/* スライダーの aria-valuetext が同じ範囲を読み上げるので、スクリーンリーダーには重ねて読ませない。 */}
      <p
        aria-hidden="true"
        className="text-[0.8125rem] font-medium whitespace-nowrap text-ink tabular-nums"
      >
        {years}
      </p>
    </div>
  );
}
