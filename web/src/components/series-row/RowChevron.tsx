/**
 * シリーズの一覧の行が、押せると示す右向きの山形を描く。
 * 動きは `className` で呼ぶ側が足す。
 */

type RowChevronProps = { className?: string };

/** 右向きの山形を描く。 */
export default function RowChevron({ className = "" }: RowChevronProps) {
  return (
    <svg
      aria-hidden="true"
      data-series-chevron
      viewBox="0 0 24 24"
      className={`absolute top-1/2 right-3 size-4 -translate-y-1/2 fill-none stroke-ink-muted stroke-2 ${className}`}
    >
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
