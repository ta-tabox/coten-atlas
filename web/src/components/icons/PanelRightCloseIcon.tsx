/**
 * 右端のパネルを閉じると示す、右の仕切りと右向きの山形のアイコンを置く。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは持たず、`Button` の中では `Button` が、ほかの場所では className が与える。
 * 色は currentColor がボタンの文字色から継ぐので、ここでは決めない。
 */

/**
 * 右端のパネルを閉じると示す、右の仕切りと右向きの山形のアイコンを描く。
 * 外枠の四角は描かず、ボタンの枠が持つ。
 * `aria-hidden` で隠すので、ボタンの名前は呼ぶ側が文字で渡す。
 */
export default function PanelRightCloseIcon({
  className,
}: {
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 4v16" />
        <path d="M7 7l5 5-5 5" />
      </g>
    </svg>
  );
}
