/**
 * 押すとサイトの外のページを開くと示す、右上を向いた矢印（↗）のアイコンを置く。
 * 枠に矢印が刺さった形の `ExternalLinkIcon` は文字のリンクの後ろに置き、この矢印はマークのリンクの隅に置く小ささでも読める形にしてある。
 *
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor がリンクの文字色から継ぐので、ここでは決めない。
 */

/**
 * 右上を向いた矢印を描く。
 * `aria-hidden` で隠すので、リンクの名前は呼ぶ側が文字で渡す。
 */
export default function ArrowUpRightIcon({
  className,
}: {
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M7 17L17 7M8 7h9v9"
      />
    </svg>
  );
}
