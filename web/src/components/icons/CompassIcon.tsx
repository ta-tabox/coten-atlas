/**
 * 北の半分を赤く、南の半分をグレーに塗った、方位磁針の針のアイコンを置く。
 *
 * 大きさと傾きは className と style で外から与える。
 */

import type { CSSProperties } from "react";

type CompassIconProps = {
  className?: string;
  style?: CSSProperties;
};

/**
 * 北の半分を赤く、南の半分をグレーに塗った、方位磁針の針のアイコンを、北を上にして描く。
 * `aria-hidden` で隠すので、ボタンの名前は呼ぶ側が文字で渡す。
 */
export default function CompassIcon({ className, style }: CompassIconProps) {
  return (
    <svg
      className={className}
      style={style}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M12 1l5 11H7z" className="fill-compass-north" />
      <path d="M7 12h10l-5 11z" className="fill-compass-south" />
    </svg>
  );
}
