"use client";

/**
 * スマホの幅で一覧のシートと詳細のシートを入れ替えるときに、1 枚のシートを出し入れする枠を描く部品を置く。
 * 上に重ねるシート（`motion` が `rise`）は高さ 0 から段の高さへ伸ばして下から出し、高さ 0 へ縮めて下へ戻す。
 * 下に置くシート（`motion` が `fade`）は高さを変えず、上のシートが上がるのと同じ時間で下へ下げきって消し、出すときは少し下から戻しながら、上のシートが下がりきるより早く出し終える。
 * 動きの時間は `globals.css` の `[data-sheet-swap]` が持ち、上がる間（`data-sheet-rising`）だけ、上のシートの高さの動きを段の移る動きより短くする。
 *
 * 隠すときも中身を描き続けるので、一覧のシートは段とスクロールの位置を残したまま戻る。
 * `children` が null になっても、下へ戻る動きの間に中身が消えないよう、最後に受け取った中身を描く。
 * 隠している間は、中のシートが地図の余白と出典表記の位置を書き換えないよう、`useIsSheetShown` が false を返す。
 */

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

/** 枠の中のシートを出しているかと、高さを 0 にして下へ下げているかで、`SheetSwap` の外では出していて下げていない。 */
type SheetSwapState = { isShown: boolean; isLowered: boolean };

const SheetSwapContext = createContext<SheetSwapState>({
  isShown: true,
  isLowered: false,
});

/** 囲んでいる `SheetSwap` が中身を出していれば true を返し、`SheetSwap` の外でも true を返す。 */
export function useIsSheetShown(): boolean {
  return useContext(SheetSwapContext).isShown;
}

/** 囲んでいる `SheetSwap` が、中のシートの高さを 0 にして下へ下げていれば true を返す。 */
export function useIsSheetLowered(): boolean {
  return useContext(SheetSwapContext).isLowered;
}

type SheetSwapProps = {
  isShown: boolean;
  motion: "rise" | "fade";
  /** 出すシートで、一度も受け取っていなければ null。 */
  children: ReactNode | null;
};

/** `isShown` が true なら中身を出し、false なら `motion` の動きで隠して、操作と読み上げから外す。 */
export default function SheetSwap({
  isShown,
  motion,
  children,
}: SheetSwapProps) {
  const [keptChildren, setKeptChildren] = useState(children);
  const [isRaised, setIsRaised] = useState(false);
  const [isRising, setIsRising] = useState(false);
  const [hasBeenShown, setHasBeenShown] = useState(isShown);

  if (children !== null && children !== keptChildren) {
    setKeptChildren(children);
  }

  if (isShown && !hasBeenShown) {
    setHasBeenShown(true);
  }

  // 出すと決めた描画では高さ 0 のまま描き、次のフレームで段の高さへ上げる。
  // 同じ描画で上げると、初めて描くシートが高さ 0 を経ずに段の高さで現れ、下から出る動きにならない。
  useEffect(() => {
    if (!isShown) {
      setIsRaised(false);
      setIsRising(false);

      return;
    }

    const frame = requestAnimationFrame(() => {
      setIsRaised(true);
      setIsRising(motion === "rise");
    });

    return () => cancelAnimationFrame(frame);
  }, [isShown, motion]);

  const isLowered = motion === "rise" && !(isShown && isRaised);

  return (
    <SheetSwapContext value={{ isShown, isLowered }}>
      <div
        data-sheet-swap={isShown ? "in" : "out"}
        data-sheet-swap-motion={motion}
        data-sheet-rising={isRising || undefined}
        data-sheet-swap-shown={hasBeenShown || undefined}
        inert={!isShown}
        // 上がりきったら、段の移る動きを入れ替えの短い時間から元の時間へ戻す。
        onTransitionEnd={(event) => {
          if (event.propertyName === "height") {
            setIsRising(false);
          }
        }}
        className="absolute inset-x-0 bottom-0"
      >
        {children ?? keptChildren}
      </div>
    </SheetSwapContext>
  );
}
