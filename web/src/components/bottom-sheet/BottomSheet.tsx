"use client";

/**
 * 画面の下から引き出す 1 枚のシートの枠を描く。
 * 受け取った要素の中身は知らず、次の順に上から並べる。
 *
 * ```
 * ┌───────────────────────────────┐
 * │              ───              │  取っ手
 * ├───────────────────────────────┤
 * │ modeSwitch     lowStageAction │  見出し（右端は `peek` の段まで。era スライダーを隠した `half`・`expanded` の段では、出し直すボタン）
 * ├───────────────────────────────┤
 * │ eraSlider                     │  `peek` の段から
 * ├───────────────────────────────┤
 * │ tagFilter                     │  `half` の段から
 * ├───────────────────────────────┤
 * │ children                      │  `half` の段から（`eraSlider` が null なら `peek` の段から）
 * └───────────────────────────────┘
 * ```
 *
 * 段（`SheetStage`）と era スライダーを出すかは保持しない。
 * どちらも props で受け取り、ドラッグとタップが決めた段を `onStageChange`、era スライダーを出す操作を `eraSlider` の `onShownChange` で返す。
 * ドラッグとタップの分け方は `use-sheet-drag.ts`、段ごとの高さは `@/components/sheet-height/use-sheet-height` が持つ。
 */

import {
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  useIsSheetShown,
  useSheetSwapHeight,
} from "@/components/bottom-sheet/SheetSwap";
import { useSheetDrag } from "@/components/bottom-sheet/use-sheet-drag";
import Button from "@/components/button/Button";
import HistoryIcon from "@/components/icons/HistoryIcon";
import {
  MeasureSheetContext,
  useSheetHeight,
} from "@/components/sheet-height/use-sheet-height";
import {
  nextSheetStage,
  SHEET_STAGE,
  type SheetStage,
} from "@/lib/sheet/sheet";

/** シートの見出しの行の下へ出す era スライダーと、`half` と `expanded` の段でスライダーを隠す・出し直す設定。 */
export type BottomSheetEraSlider = {
  slider: ReactNode;
  /** `half` と `expanded` の段で era スライダーを隠しているとき、出し直すボタンに表示する、カレントウィンドウの年の範囲の文字。 */
  windowLabel: string;
  /**
   * `half` と `expanded` の段で era スライダーを出すか。
   * `peek` の段では常に出し、`collapsed` の段では出さない。
   */
  isShown: boolean;
  onShownChange: (isShown: boolean) => void;
  /**
   * `half` と `expanded` の段で era スライダーを隠しているときに、見出しの行の右端へスライダーを出し直すボタンを出すか。
   * 中身の側が出し直すボタンを持つときは false にする。
   */
  hasRestoreButton: boolean;
};

type BottomSheetProps = {
  stage: SheetStage;
  /** シートが取る段を低い順に並べたもので、ドラッグとキーボードの循環はこの段だけへ移す。 */
  stages: readonly SheetStage[];
  onStageChange: (stage: SheetStage) => void;
  /** 画面には出さず、シートの名前として読み上げに使う。 */
  label: string;
  /** シートの `data-testid` で、一覧と詳細のシートをテストが見分ける。 */
  testId: string;
  /**
   * 取っ手の行の下の見出しの行の左端に、`collapsed` 以外の段で出す、一覧の区画を切り替える部品。
   * null なら置かない。
   */
  modeSwitch: ReactNode;
  /**
   * `peek` 以下の段で、見出しの行の右端に `modeSwitch` と並べて出すボタン。
   * 省けば置かない。
   */
  lowStageAction?: ReactNode;
  /**
   * `peek` の段と、`half` と `expanded` の段で出す設定のときに、取っ手の下へ出す era スライダー。
   * null なら `peek` の段の高さを、`children` の中の `data-sheet-peek-end` の要素の下端までにする。
   */
  eraSlider: BottomSheetEraSlider | null;
  /**
   * `half` と `expanded` の段で、era スライダーと `children` の間に出す、タグの絞り込みの区画。
   * `peek` の段の高さには含めない。
   * 省けば置かない。
   */
  tagFilter?: ReactNode;
  /**
   * 段が変わった後にシートが取る高さ（px）を、段が変わるたびに渡して呼ぶ。
   * 高さの動きの途中の値ではなく、動き終わった後の値を渡す。
   */
  onTargetHeightChange: (height: number) => void;
  /** 末尾に `data-sheet-content-end` の要素を置くと、中身が短いときに、`expanded` の段の高さを中身に合わせて低くする。 */
  children: ReactNode;
};

/** シートの高さ（px）を書く、ルート要素の CSS の変数の名前で、`globals.css` の出典表記の位置が読む。 */
const SHEET_HEIGHT_PROPERTY = "--sheet-height";

/**
 * 取っ手の行・era スライダー・中身の領域を縦に並べたシートを描く。
 * シートのどこからでも縦のドラッグでシートを動かし、取っ手と中身のタップで段を移す。
 */
export default function BottomSheet({
  stage,
  stages,
  onStageChange,
  label,
  testId,
  modeSwitch,
  lowStageAction,
  eraSlider,
  tagFilter,
  onTargetHeightChange,
  children,
}: BottomSheetProps) {
  const bodyId = useId();
  const isShown = useIsSheetShown();
  const swapHeight = useSheetSwapHeight();
  const sheetRef = useRef<HTMLElement>(null);
  const handleRowRef = useRef<HTMLDivElement>(null);
  const handleButtonRef = useRef<HTMLButtonElement>(null);
  const headingRowRef = useRef<HTMLDivElement>(null);
  const eraContentRef = useRef<HTMLDivElement>(null);
  const { measure, isContentOverflowing, getTargetHeight, getHeightStyle } =
    useSheetHeight({
      sheetRef,
      handleRowRef,
      headingRowRef,
      eraContentRef,
    });

  // 最初の高さを測るまでは動かさない。
  // 動かすと、最初の描画で高さ 0 から伸びる。
  const [isAnimated, setIsAnimated] = useState(false);

  const isHalfOrExpandedStage =
    stage === SHEET_STAGE.half || stage === SHEET_STAGE.expanded;

  // era スライダーを置かないシートは、`peek` の段でも中身の頭を見せる。
  const isListShown =
    isHalfOrExpandedStage || (eraSlider === null && stage === SHEET_STAGE.peek);
  const isEraSliderHidden =
    isHalfOrExpandedStage && !(eraSlider?.isShown ?? false);
  const isEraShown = stage !== SHEET_STAGE.collapsed && !isEraSliderHidden;

  useEffect(() => setIsAnimated(true), []);

  // 隠しているシートの高さで地図の余白を変えないよう、出しているときだけ渡す。
  useLayoutEffect(() => {
    if (isShown) {
      onTargetHeightChange(getTargetHeight(stage));
    }
  }, [isShown, stage, getTargetHeight, onTargetHeightChange]);

  // 出典表記をシートの上端に付けて動かすので、動きとドラッグの途中も含めた高さを書く。
  // 高さの動きとドラッグの間はフレームごとに高さが変わるので、React の描画を通さず、大きさの変化を受けて直に書く。
  useEffect(() => {
    const sheet = sheetRef.current;

    if (!isShown || sheet === null) {
      return;
    }

    const observer = new ResizeObserver(() => {
      document.documentElement.style.setProperty(
        SHEET_HEIGHT_PROPERTY,
        `${sheet.getBoundingClientRect().height}px`,
      );
    });

    observer.observe(sheet);

    return () => observer.disconnect();
  }, [isShown]);

  const dragHandlers = useSheetDrag({
    sheetRef,
    handleRowRef,
    handleButtonRef,
    stage,
    getStops: () =>
      stages.map((stop) => ({
        stage: stop,
        heightPx: getTargetHeight(stop),
      })),
    getHeightStyle,
    onStageChange,
  });

  /** `half` と `expanded` の段で era スライダーを隠している間だけ、見出しの行の右端に出る、スライダーを出し直すボタン。 */
  const restoreEraSliderButton = isEraSliderHidden &&
    eraSlider?.hasRestoreButton && (
      <Button
        size="small"
        aria-label={`時代を変える（${eraSlider.windowLabel}）`}
        onClick={() => eraSlider.onShownChange(true)}
        className="ml-auto min-w-0 shrink animate-panel-in tabular-nums motion-reduce:animate-none"
      >
        <HistoryIcon className="size-3.5 flex-none" />
        <span className="truncate text-[0.8125rem]">
          {eraSlider.windowLabel}
        </span>
      </Button>
    );

  // 囲む `SheetSwap` が高さを渡している間は、段の高さでなくその高さを取る。
  const heightStyle = swapHeight ?? getHeightStyle(stage);

  return (
    <aside
      ref={sheetRef}
      aria-label={label}
      data-testid={testId}
      data-bottom-sheet
      data-stage={stage}
      data-sheet-content-overflow={isContentOverflowing || undefined}
      style={{ height: heightStyle }}
      className={`flex min-h-0 flex-col overflow-hidden rounded-t-box border border-b-0 border-frame bg-paper font-body text-ink shadow-panel ${isAnimated ? "transition-[height] duration-(--duration-sheet) ease-sheet motion-reduce:transition-none" : ""}`}
      {...dragHandlers}
    >
      <div
        ref={handleRowRef}
        data-testid="bottom-sheet-handle"
        className="relative flex-none touch-none"
      >
        {/* ポインタの操作はシートが受けるので、ボタンの click はキーボードと読み上げの操作（`detail` が 0）だけを段の移動に使う。 */}
        <button
          ref={handleButtonRef}
          type="button"
          aria-expanded={stage !== SHEET_STAGE.collapsed}
          aria-controls={bodyId}
          onClick={(event) => {
            if (event.detail === 0) {
              onStageChange(nextSheetStage(stage, stages));
            }
          }}
          className="flex h-5 w-full items-start justify-center px-4 pt-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
        >
          <span
            aria-hidden="true"
            className="h-1 w-10 rounded-full bg-handle"
          />
          <span className="sr-only">{label}</span>
        </button>
      </div>

      {/* シートの高さに収まらない領域は、ドラッグでシートを広げる途中で中身が見えるよう描いたままにし、`inert` でフォーカスと読み上げからだけ外す。 */}
      {/* 幅が足りない端末では、行を折り返さず、時代を変えるボタンの年の範囲を省略する。
          右端のボタンが入れ替わっても下の領域が上下に跳ねないよう、ボタンの高さの分を常に空ける。 */}
      {(modeSwitch !== null || restoreEraSliderButton) && (
        <div
          ref={headingRowRef}
          inert={stage === SHEET_STAGE.collapsed}
          className="flex min-h-[calc(var(--spacing-control)+--spacing(1))] flex-none items-center justify-between gap-1 px-frame-inset pb-1"
        >
          {modeSwitch}
          {!isHalfOrExpandedStage && lowStageAction && (
            <div className="animate-panel-in motion-reduce:animate-none">
              {lowStageAction}
            </div>
          )}
          {restoreEraSliderButton}
        </div>
      )}

      {/* `half` と `expanded` の段で隠す設定のときは、領域の高さを 0 にする。
          `collapsed` の段は 0 にせず、シートの高さが隠す。 */}
      {eraSlider !== null && (
        <div
          data-sheet-era
          inert={!isEraShown}
          data-expanded={!isEraSliderHidden}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              ref={eraContentRef}
              data-sheet-horizontal
              className="px-frame-inset pb-3"
            >
              {eraSlider.slider}
            </div>
          </div>
        </div>
      )}

      {/* touch-pan-y は、シートの上のピンチでページが拡大されないよう、縦のスクロール以外のタッチの動作を外す指定で、タグの絞り込みの区画と中身の領域の両方に付ける。 */}
      {tagFilter !== undefined && (
        <div
          data-sheet-tag-filter
          inert={!isListShown}
          className="flex-none touch-pan-y"
        >
          {tagFilter}
        </div>
      )}

      <div
        id={bodyId}
        inert={!isListShown}
        className="flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden"
      >
        <MeasureSheetContext value={measure}>{children}</MeasureSheetContext>
      </div>
    </aside>
  );
}
