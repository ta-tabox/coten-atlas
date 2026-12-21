"use client";

/**
 * スマホの幅で一覧のシートと詳細のシートを入れ替えるときに、1 枚のシートを画面の下から出し入れする枠を描く部品を置く。
 * 出し入れの動きと、出す側の動きを少し遅らせる時間は `globals.css` の `[data-sheet-swap]` が持つ。
 *
 * 隠すときも中身を描き続けるので、一覧のシートは段とスクロールの位置を残したまま戻る。
 * `children` が null になっても、下へ戻る動きの間に中身が消えないよう、最後に受け取った中身を描く。
 * 隠している間は、中のシートが地図の余白と出典表記の位置を書き換えないよう、`useIsSheetShown` が false を返す。
 */

import { createContext, type ReactNode, useContext, useState } from "react";

/** 囲んでいる `SheetSwap` が中身を出しているかを、`useIsSheetShown` へ渡す。 */
const SheetShownContext = createContext(true);

/** 囲んでいる `SheetSwap` が中身を出していれば true を返し、`SheetSwap` の外でも true を返す。 */
export function useIsSheetShown(): boolean {
  return useContext(SheetShownContext);
}

type SheetSwapProps = {
  isShown: boolean;
  /** 出すシートで、一度も受け取っていなければ null。 */
  children: ReactNode | null;
};

/** `isShown` が true なら中身を画面の下から出し、false なら画面の下へ戻して、操作と読み上げから外す。 */
export default function SheetSwap({ isShown, children }: SheetSwapProps) {
  const [keptChildren, setKeptChildren] = useState(children);

  if (children !== null && children !== keptChildren) {
    setKeptChildren(children);
  }

  return (
    <SheetShownContext value={isShown}>
      <div
        data-sheet-swap={isShown ? "in" : "out"}
        inert={!isShown}
        className="absolute inset-x-0 bottom-0"
      >
        {children ?? keptChildren}
      </div>
    </SheetShownContext>
  );
}
