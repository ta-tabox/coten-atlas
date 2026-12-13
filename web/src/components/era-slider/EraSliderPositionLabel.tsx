/**
 * era スライダーの見出しに、選択中のシリーズが全期間のどこにあるかを示すスライダーだと伝える見出しを描く部品を置く。
 * 題名と期間は持たず、同じシートの詳細が出す。
 */

/** 選択の色の小さな丸と「歴史上の位置」の文字を並べる。 */
export default function EraSliderPositionLabel() {
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span
        aria-hidden="true"
        className="size-2 flex-none rounded-full bg-selected"
      />
      <p className="text-[0.8125rem] font-medium whitespace-nowrap text-ink">
        歴史上の位置
      </p>
    </div>
  );
}
