"use client";

/**
 * スマホの幅で一覧のシートと詳細のシートを入れ替えるときに、1 枚のシートを出し入れする枠を描く部品を置く。
 * 上に重ねるシート（`motion` が `rise`）は、前に出していたシートの高さから段の高さへ伸び縮みさせて出し、高さ 0 へ縮めて下へ戻す。
 * 下に置くシート（`motion` が `fade`）は高さを変えず、上のシートが上がるのと同じ時間で下へ下げきって消し、出すときは動かさず、上のシートの奥にすぐ出す。
 * 上のシートの高さの状態は枠の `data-sheet-swap-phase` に書き、動きの時間は `globals.css` の `[data-sheet-swap]` が持つ。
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
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { readReducedMotion } from "@/components/motion/reduced-motion";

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
 * `parked` は隠して前に出していたシートの高さ（`--sheet-height`）に動きなしで合わせて待ち、`rising` は段の高さへ動く途中、`raised` は段の高さ、`lowering` は高さ 0 へ縮める途中である。
 */
type RisePhase = "parked" | "rising" | "raised" | "lowering";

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
  const [phase, setPhase] = useState<RisePhase>("parked");

  // 中身が null になった描画では、下へ戻る動きの間に中身が消えないよう、前の描画の中身を描く。
  const lastChildren = useRef(children);

  useLayoutEffect(() => {
    if (children !== null) {
      lastChildren.current = children;
    }
  });

  // 隠すと決めた描画から、高さ 0 へ縮め始める。
  // 動きを減らす設定では縮める動きが終わった合図（`transitionend`）が来ないので、縮める途中を経ずに待つ状態へ移す。
  if (!isShown && (phase === "rising" || phase === "raised")) {
    setPhase(readReducedMotion() ? "parked" : "lowering");
  }

  // 出すと決めた描画では前のシートの高さのまま描き、次のフレームで段の高さへ動かす。
  // 同じ描画で動かすと、前のシートの高さを経ずに段の高さで現れ、前のシートの位置から出る動きにならない。
  useEffect(() => {
    if (!isShown) {
      return;
    }

    const frame = requestAnimationFrame(() =>
      setPhase(readReducedMotion() ? "raised" : "rising"),
    );

    return () => cancelAnimationFrame(frame);
  }, [isShown]);

  return (
    <SheetSwapContext value={{ isShown, height: getSwapHeight(motion, phase) }}>
      <div
        data-sheet-swap={isShown ? "in" : "out"}
        data-sheet-swap-motion={motion}
        data-sheet-swap-phase={motion === "rise" ? phase : undefined}
        inert={!isShown}
        onTransitionEnd={(event) => {
          if (event.propertyName === "height") {
            setPhase(getPhaseAfterTransition);
          }
        }}
        className="absolute inset-x-0 bottom-0"
      >
        {children ?? lastChildren.current}
      </div>
    </SheetSwapContext>
  );
}

/**
 * 高さの動きが終わった後の状態を返す。
 * 上がりきったら段の高さに留め、下げきったら、次に出すときに前のシートの高さから動かせるよう、前のシートの高さで待つ。
 */
function getPhaseAfterTransition(phase: RisePhase): RisePhase {
  if (phase === "rising") {
    return "raised";
  }

  return phase === "lowering" ? "parked" : phase;
}

/**
 * `motion` のシートへ渡す `height` の値を、高さの状態（`phase`）から返す。
 * 下に置くシート（`fade`）は高さを変えないので、常に null を返す。
 */
function getSwapHeight(
  motion: SheetSwapProps["motion"],
  phase: RisePhase,
): string | null {
  if (motion === "fade" || phase === "rising" || phase === "raised") {
    return null;
  }

  return phase === "lowering" ? "0px" : PARKED_HEIGHT;
}
