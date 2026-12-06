/**
 * シリーズの一覧の行が、押せると示す右向きの山形を置く。
 *
 * 山形は右端の縦中央へ絶対配置で置くので、文字と重ならない余白は呼ぶ側が持つ。
 * 押したときとホバーしたときの動きは、`className` で呼ぶ側が足す。
 */

type RowChevronProps = {
  /** 動きのクラスなど、呼ぶ側が足す。 */
  className?: string;
};

/**
 * 右向きの山形を描く。
 * `aria-hidden` で隠すので、行の名前は呼ぶ側が文字で渡す。
 */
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
