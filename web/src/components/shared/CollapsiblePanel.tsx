"use client";

/**
 * 地図の上に重ねる、開閉できるパネルの枠と、閉じている間に枠の代わりに出す開くボタンを描く部品を置く。
 * 開閉の動きと、中身に合わせた高さの動きをこの部品の中に持ち、使う側は開閉の値と中身だけを渡す。
 *
 * 開閉の値も、枠の中に置く閉じるボタンも持たない。
 */

import type { ReactNode } from "react";
import { useHeightMotion } from "@/components/motion/use-height-motion";
import { usePresenceMotion } from "@/components/motion/use-presence-motion";
import Button from "@/components/shared/Button";

/** 画面のどちらの端へ閉じるかごとの、枠と開くボタンが広がる元の角。 */
const ORIGIN_CLASS_NAMES = {
  left: "origin-top-left",
  right: "origin-top-right",
} as const;

type CollapsiblePanelProps = {
  isOpen: boolean;
  onOpen: () => void;
  /** 閉じている間に出すボタンの文。 */
  openLabel: string;
  /** 画面のどちらの端へ閉じるか。 */
  side: keyof typeof ORIGIN_CLASS_NAMES;
  /** `children` の中の、枠の名前になる見出しの id。 */
  labelledBy: string;
  /** 枠の幅と、内側の余白と行の高さ。 */
  className: string;
  children: ReactNode;
};

/**
 * `children` を角丸と罫線の枠に入れて描き、閉じている間は、枠の代わりに開くボタンだけを出す。
 * 枠は開くと `side` の上の角から広がって現れ、閉じると同じ角へ縮んで消えてから、開くボタンに替わる。
 * 開いたまま中身の高さが変わると、枠の高さも合わせて動かす。
 *
 * 閉じている間も `children` を描き続けるので、中身はスクロールの位置を残したまま開き直す。
 * 枠の高さは中身の高さで、親の要素が縦の flex コンテナで高さの上限を持つなら、その上限まで縮む。
 */
export default function CollapsiblePanel({
  isOpen,
  onOpen,
  openLabel,
  side,
  labelledBy,
  className,
  children,
}: CollapsiblePanelProps) {
  const panelRef = useHeightMotion<HTMLElement>();
  const { isPresent, motionClassName, motionProps } = usePresenceMotion(isOpen);
  const originClassName = ORIGIN_CLASS_NAMES[side];

  return (
    <>
      <aside
        ref={panelRef}
        aria-labelledby={labelledBy}
        hidden={!isPresent}
        {...motionProps}
        className={`flex min-h-0 max-w-full flex-col overflow-hidden rounded-box border border-rule bg-paper font-body text-ink shadow-sm ${originClassName} ${className} ${motionClassName}`}
      >
        {children}
      </aside>
      {!isPresent && (
        // 副のボタンの地は半透明なので、下の地図が透けないよう、不透明な白い地に載せる。
        <div
          className={`flex animate-panel-in rounded-full bg-paper shadow-sm motion-reduce:animate-none ${originClassName}`}
        >
          <Button size="medium" onClick={onOpen} aria-expanded={false}>
            {openLabel}
          </Button>
        </div>
      )}
    </>
  );
}
