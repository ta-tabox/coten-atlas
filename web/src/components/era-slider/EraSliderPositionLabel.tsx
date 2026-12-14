/**
 * スマホの幅のシートで、シリーズを選んでいる間の era スライダーの見出し（帯と同じ形の見本と「歴史上の位置」の文字）を描く部品を置く。
 * 選択中のシリーズの題名と期間は出さず、同じシートの詳細が出す。
 */

/** トラックの上の帯と同じ形の見本と「歴史上の位置」の文字を並べる。 */
export default function EraSliderPositionLabel() {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      {/* 見出しが、トラックの上の帯で示す範囲のことであると、帯と同じ形の見本で結ぶ。 */}
      <span
        aria-hidden="true"
        className="era-slider-window h-2.75 w-3 shrink-0 rounded-xs"
      />
      <p className="text-[0.8125rem] font-medium whitespace-nowrap text-ink">
        歴史上の位置
      </p>
    </div>
  );
}
