/**
 * 場所を表す、地図のピンのアイコンを置く。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor が親の文字色から継ぐので、ここでは決めない。
 */

/**
 * 場所を表す、地図のピンのアイコンを描く。
 * `aria-hidden` で隠すので、場所の名前は呼ぶ側が文字で渡す。
 */
export default function MapPinIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6"
      />
    </svg>
  );
}
