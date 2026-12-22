"use client";

/**
 * スマホの幅で一覧のシートと詳細のシートを入れ替えるときに、1 枚のシートを出し入れする枠を描く部品を置く。
 * 上に重ねるシート（`motion` が `rise`）は、前に出していたシートの高さから段の高さへ伸び縮みさせて出し、高さ 0 へ縮めて下へ戻す。
 * 下に置くシート（`motion` が `fade`）は高さを変えず、上のシートが上がるのと同じ時間で下へ下げきって消し、出すときは動かさず、上のシートの奥にすぐ出す。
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

/**
 * 枠の中のシートを出しているかと、段の高さの代わりにシートへ渡す `height` の値。
 * `SheetSwap` の外では出していて、高さを渡さない（null）。
 */
type SheetSwapState = { isShown: boolean; height: string | null };

const SheetSwapContext = createContext<SheetSwapState>({
  isShown: true,
  height: null,
});

/**
 * 上に重ねるシートの高さの状態。
 * `raised` は段の高さ、`lowering` は高さ 0 へ縮める途中、`parked` は前に出していたシートの高さ（`--sheet-height`）に合わせて待つ状態である。
 */
type RisePhase = "raised" | "lowering" | "parked";

/** `parked` の間のシートの高さで、出しているシートが書く `--sheet-height` を読む。 */
const PARKED_HEIGHT = "var(--sheet-height, 0px)";

/** 囲んでいる `SheetSwap` が中身を出していれば true を返し、`SheetSwap` の外でも true を返す。 */
export function useIsSheetShown(): boolean {
  return useContext(SheetSwapContext).isShown;
}

/**
 * 囲んでいる `SheetSwap` が、段の高さの代わりに中のシートへ渡す `height` の値を返す。
 * 段の高さのままでよければ null を返し、`SheetSwap` の外でも null を返す。
 */
export function useSheetSwapHeight(): string | null {
  return useContext(SheetSwapContext).height;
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
  const [phase, setPhase] = useState<RisePhase>("parked");
  const [isRising, setIsRising] = useState(false);
  const [hasBeenShown, setHasBeenShown] = useState(isShown);

  if (children !== null && children !== keptChildren) {
    setKeptChildren(children);
  }

  if (isShown && !hasBeenShown) {
    setHasBeenShown(true);
  }

  // 出すと決めた描画では前のシートの高さのまま描き、次のフレームで段の高さへ動かす。
  // 同じ描画で動かすと、前のシートの高さを経ずに段の高さで現れ、前のシートの位置から出る動きにならない。
  useEffect(() => {
    if (!isShown) {
      setPhase((previous) => (previous === "parked" ? "parked" : "lowering"));
      setIsRising(false);

      return;
    }

    const frame = requestAnimationFrame(() => {
      setPhase("raised");
      setIsRising(motion === "rise");
    });

    return () => cancelAnimationFrame(frame);
  }, [isShown, motion]);

  // 隠すと決めた描画では、effect が `phase` を変える前から高さ 0 へ縮め始める。
  const currentPhase = !isShown && phase === "raised" ? "lowering" : phase;
  const height = getSwapHeight(motion, currentPhase);

  return (
    <SheetSwapContext value={{ isShown, height }}>
      <div
        data-sheet-swap={isShown ? "in" : "out"}
        data-sheet-swap-motion={motion}
        data-sheet-rising={isRising || undefined}
        data-sheet-swap-shown={hasBeenShown || undefined}
        data-sheet-swap-parked={
          (motion === "rise" && height === PARKED_HEIGHT) || undefined
        }
        inert={!isShown}
        // 上がりきったら、段の移る動きを入れ替えの短い時間から元の時間へ戻す。
        // 下げきったら、次に出すときに前のシートの高さから動かせるよう、前のシートの高さで待つ。
        onTransitionEnd={(event) => {
          if (event.propertyName !== "height") {
            return;
          }

          setIsRising(false);

          if (!isShown) {
            setPhase("parked");
          }
        }}
        className="absolute inset-x-0 bottom-0"
      >
        {children ?? keptChildren}
      </div>
    </SheetSwapContext>
  );
}

/**
 * `motion` のシートへ渡す `height` の値を、高さの状態（`phase`）から返す。
 * 下に置くシート（`fade`）は高さを変えないので、常に null を返す。
 */
function getSwapHeight(
  motion: SheetSwapProps["motion"],
  phase: RisePhase,
): string | null {
  if (motion === "fade" || phase === "raised") {
    return null;
  }

  return phase === "lowering" ? "0px" : PARKED_HEIGHT;
}
