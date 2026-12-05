/**
 * シリーズの一覧の行が、押せると示す右向きの山形を置く。
 *
 * 行の右端の縦中央に、`relative` を持つ行の中へ絶対配置で置く。
 * 行は右に `pr-9` の余白を取り、文字と山形を重ねない。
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
