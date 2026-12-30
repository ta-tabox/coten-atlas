/**
 * era スライダーの見出しに、スライダーが描く窓の年の範囲を文字で描く部品を置く。
 * 年の範囲を求めるのは持たず、`EraSlider` が渡す。
 */

type EraSliderWindowLabelProps = {
  /** 窓の年の範囲を表示用に整えた文字。 */
  years: string;
};

/** 帯の見本と「表示中」と年の範囲（`years`）を、文字の下端を揃えて並べる。 */
export default function EraSliderWindowLabel({
  years,
}: EraSliderWindowLabelProps) {
  return (
    <div className="flex shrink-0 items-baseline gap-1.5">
      {/* 右の年の範囲が、トラックの上の帯で示す範囲であることを、帯と同じ形の見本で結ぶ。 */}
      <span
        aria-hidden="true"
        className="era-slider-window h-2.75 w-3 shrink-0 self-center rounded-xs"
      />
      <span className="text-[0.75rem] max-md:text-[0.8125rem] whitespace-nowrap text-ink-muted">
        表示中
      </span>
      {/* スライダーの aria-valuetext が同じ範囲を読み上げるので、スクリーンリーダーには重ねて読ませない。 */}
      <p
        aria-hidden="true"
        className="text-[0.8125rem] font-medium max-md:text-[0.875rem] whitespace-nowrap text-ink tabular-nums"
      >
        {years}
      </p>
    </div>
  );
}
