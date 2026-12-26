/**
 * シリーズの一覧の行が、押せると示す右向きの山形を描く。
 *
 * 山形は、行にマウスを載せると右へ 2px、行を押すと右へ 4px ずれる。
 * 行を `group` を付けた `PressRippleButton` で描けば、押した後も波が出ている間はずれを保つ。
 */

type RowChevronProps = {
  /**
   * 行の中の位置のユーティリティ。
   * 省くと、右端の上下の中央に置く。
   */
  position?: string;
};

/** 右向きの山形を描く。 */
export default function RowChevron({
  position = "top-1/2 right-3 -translate-y-1/2",
}: RowChevronProps) {
  return (
    <svg
      aria-hidden="true"
      data-series-chevron
      viewBox="0 0 24 24"
      className={`absolute ${position} size-4 fill-none stroke-ink-muted stroke-2 transition-transform duration-200 ease-tap group-hover:translate-x-0.5 group-active:translate-x-1 group-data-rippling:translate-x-1 motion-reduce:transition-none`}
    >
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
