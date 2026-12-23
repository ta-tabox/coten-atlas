/**
 * 押すと音声の配信先を選べると示す、ヘッドホンのアイコン。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor が周りの文字から継ぐので、ここでは決めない。
 */

/**
 * ヘッドホンのアイコンを描く。
 * `aria-hidden` で隠すので、押す要素の名前は呼ぶ側が文字で渡す。
 */
export default function HeadphonesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 17v-5a8 8 0 0 1 16 0v5M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z"
      />
    </svg>
  );
}
