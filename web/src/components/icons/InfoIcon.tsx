/**
 * 補足の文があることを表す、丸で囲んだ i のアイコンを置く。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは持たず、`Button` の中では `Button` が、ほかの場所では className が与える。
 * 色は currentColor がボタンの文字色から継ぐので、ここでは決めない。
 */

/**
 * 補足の文があることを表す、丸で囲んだ i のアイコンを描く。
 * `aria-hidden` で隠すので、ボタンの名前は呼ぶ側が文字で渡す。
 */
export default function InfoIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 16v-4M12 8h.01"
      />
    </svg>
  );
}
