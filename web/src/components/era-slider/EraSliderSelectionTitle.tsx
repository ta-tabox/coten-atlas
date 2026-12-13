/**
 * era スライダーの見出しに、選択中のシリーズの題名と期間を並べて描く部品を置く。
 * どのシリーズを選んでいるかは持たず、呼び出し側が題名と期間の文字を渡す。
 */

type EraSliderSelectionTitleProps = {
  title: string;
  /** 選択中のシリーズの期間を表示用に整えた文字。 */
  years: string;
};

/**
 * 題名を太字で、続けて期間（`years`）を補助の文字色で 1 行に並べる。
 * 題名が行に収まらなければ末尾を省略し、全文は `title` 属性に残してマウスを載せると出す。
 */
export default function EraSliderSelectionTitle({
  title,
  years,
}: EraSliderSelectionTitleProps) {
  return (
    <div className="flex min-w-0 items-baseline gap-2">
      <p
        title={title}
        className="min-w-0 truncate font-heading text-[0.875rem] font-bold text-heading"
      >
        {title}
      </p>
      <p className="flex-none text-[0.8125rem] whitespace-nowrap text-ink-muted tabular-nums">
        {years}
      </p>
    </div>
  );
}
