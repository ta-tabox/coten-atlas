/**
 * 押すとリンクが出ると示す、二つの輪をつないだ鎖のアイコン。
 *
 * 細い線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor が周りの文字から継ぐので、ここでは決めない。
 */

/**
 * 鎖のアイコンを描く。
 * `aria-hidden` で隠すので、押す要素の名前は呼ぶ側が文字で渡す。
 */
export default function LinkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"
      />
    </svg>
  );
}
