/**
 * 押すとサイトの外のページを開くと示す、右上を向いた矢印（↗）のアイコンを置く。
 * 枠に矢印が刺さった形の `ExternalLinkIcon` と違って矢印だけを描くので、小さく描いても形が読める。
 *
 * 矢印は、リンクにマウスを載せると右上へ 2px ずれ、押した直後（`data-pressed`）は 4px まで進む。
 * タッチ端末では指を離してから `click` が来るまでに間があり、`:active` でも進めると、戻りかけてからもう一度進むので、`:active` は使わない。
 * ずれはリンクの `group` から読むので、リンクの要素は `group` を持つ。
 * 線で描くので、太さは stroke-width が持つ。
 * 大きさは className で外から与える。
 * 色は currentColor がリンクの文字色から継ぐので、ここでは決めない。
 */

/**
 * 右上を向いた矢印を描く。
 * `aria-hidden` で隠すので、リンクの名前は呼ぶ側が文字で渡す。
 */
export default function ArrowUpRightIcon({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      className={`transition-transform duration-200 ease-tap group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-data-pressed:translate-x-1 group-data-pressed:-translate-y-1 motion-reduce:transition-none ${className}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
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
