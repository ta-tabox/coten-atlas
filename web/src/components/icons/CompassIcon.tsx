/**
 * 北の半分を赤く、南の半分をグレーに塗った、角の丸い方位磁針の針のアイコンを置く。
 *
 * 大きさと傾きは持たず、大きさは `Button` が、傾きは style が与える。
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
      <path
        d="M7.5 12C7.5 8.6 10.2 4 11.2 2.5a.96.96 0 0 1 1.6 0C13.8 4 16.5 8.6 16.5 12z"
        className="fill-compass-north"
      />
      <path
        d="M7.5 12c0 3.4 2.7 8 3.7 9.5a.96.96 0 0 0 1.6 0c1-1.5 3.7-6.1 3.7-9.5z"
        className="fill-compass-south"
      />
    </svg>
  );
}
