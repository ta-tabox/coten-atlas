/**
 * 北の向きを示す、上半分を塗った方位磁針の針のアイコンを置く。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor がボタンの文字色から継ぐので、ここでは決めない。
 */

/**
 * 北の向きを示す、上半分を塗った方位磁針の針のアイコンを描く。
 * `aria-hidden` で隠すので、ボタンの名前は呼ぶ側が文字で渡す。
 */
export default function NorthIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round">
        <path d="M12 2.5L17 12H7z" fill="currentColor" />
        <path d="M7 12l5 9.5L17 12z" fill="none" />
      </g>
    </svg>
  );
}
