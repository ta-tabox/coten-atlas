/**
 * 固定していて操作を受けないと示す、鍵のアイコンを置く。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor が親の文字色から継ぐので、ここでは決めない。
 */

/**
 * 固定していて操作を受けないと示す、鍵のアイコンを描く。
 * `aria-hidden` で隠すので、固定していることは呼ぶ側が文字で渡す。
 */
export default function LockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z"
      />
    </svg>
  );
}
