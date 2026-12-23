"use client";

/**
 * 画面の下から引き出す 1 枚のシートの枠を描く。
 * 枠は取っ手の行・`modeSwitch` を置く見出しの行・era スライダーを入れる領域・`tagFilter` の行・`children` を入れるスクロールの領域で構成し、`modeSwitch`・`tagFilter`・`children` の中身は知らない。
 *
 * 段（`SheetStage`）と era スライダーを出すかは保持しない。
 * どちらも props で受け取り、ドラッグとタップが決めた段を `onStageChange`、era スライダーを出す操作を `eraSlider` の `onShownChange` で返す。
 * ドラッグとタップの分け方は `use-sheet-drag.ts` が持つ。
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
import HistoryIcon from "@/components/icons/HistoryIcon";
import {
  fullHeightPx,
  listHeightPx,
  nextSheetStage,
  SHEET_FULL_TOP_REM,
  SHEET_LIST_RATIO,
  SHEET_STAGE,
  type SheetStage,
} from "@/lib/map/sheet";

/** シートの見出しの行の下へ出す era スライダーと、`list` の段でスライダーを隠す・出し直す設定。 */
export type BottomSheetEraSlider = {
  slider: ReactNode;
  /** `list` の段で era スライダーを隠しているとき、出し直すボタンに表示する、カレントウィンドウの年の範囲の文字。 */
  windowLabel: string;
  /**
   * `list` の段で era スライダーを出すか。
   * `era` の段では常に出し、`closed` と `full` の段では出さない。
   */
  isShown: boolean;
  onShownChange: (isShown: boolean) => void;
  /**
   * `list` の段で era スライダーを隠しているときに、見出しの行の右端へスライダーを出し直すボタンを出すか。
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
   * 取っ手の行の下の見出しの行の左端に、`closed` 以外の段で出す、一覧の区画を切り替える部品。
   * null なら置かない。
   */
  modeSwitch: ReactNode;
  /**
   * `era` の段と、`list` の段で出す設定のときに、取っ手の下へ出す era スライダー。
   * null なら `era` の段の高さを、`children` の中の `data-sheet-era-end` の要素の下端までにする。
   */
  eraSlider: BottomSheetEraSlider | null;
  /**
   * era スライダーの下に、`closed` 以外の段で出す、タグの絞り込みの行。
   * 省けば置かない。
   */
  tagFilter?: ReactNode;
  /**
   * 段が変わった後にシートが取る高さ（px）を、段が変わるたびに渡して呼ぶ。
   * 高さの動きの途中の値ではなく、動き終わった後の値を渡す。
   */
  onTargetHeightChange: (height: number) => void;
  children: ReactNode;
};

/**
 * `closed` と `era` の段のシートの高さ（px）。
 * CSS の transition は `height: auto` から動かせないので、中身で決まる二つの段の高さも、描いた要素を測った数値で持つ。
 */
type MeasuredHeights = { closed: number; era: number };

/** シートの高さ（px）を書く、ルート要素の CSS の変数の名前で、`globals.css` の出典表記の位置が読む。 */
const SHEET_HEIGHT_PROPERTY = "--sheet-height";

/** `era` の段の高さを中身の `data-sheet-era-end` の要素で決めるときに、その要素の下端の下に足す余白（px）。 */
const ERA_END_GAP_PX = 12;

/**
 * `stage` の段のシートの高さ（px）を返す。
 * `list` と `full` の段は画面の高さから求める。
 */
function getTargetHeight(stage: SheetStage, measured: MeasuredHeights): number {
  if (stage === SHEET_STAGE.list) {
    return listHeightPx(window.innerHeight);
  }

  if (stage === SHEET_STAGE.full) {
    return fullHeightPx(
      window.innerHeight,
      Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
    );
  }

  return stage === SHEET_STAGE.era ? measured.era : measured.closed;
}

/**
 * シートの `height` に渡す値を返す。
 * `list` と `full` の段は、端末の画面の高さの変化に追従するよう `dvh` で渡す。
 */
function getHeightStyle(stage: SheetStage, measured: MeasuredHeights): string {
  if (stage === SHEET_STAGE.list) {
    return `${SHEET_LIST_RATIO * 100}dvh`;
  }

  if (stage === SHEET_STAGE.full) {
    return `calc(100dvh - ${SHEET_FULL_TOP_REM}rem)`;
  }

  return `${getTargetHeight(stage, measured)}px`;
}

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
  const tagFilterRowRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<MeasuredHeights>({
    closed: 0,
    era: 0,
  });

  // 最初の高さを測るまでは動かさない。
  // 動かすと、最初の描画で高さ 0 から伸びる。
  const [isAnimated, setIsAnimated] = useState(false);

  // era スライダーを置かないシートは、`era` の段でも中身の頭を見せる。
  const isListShown =
    stage === SHEET_STAGE.list ||
    stage === SHEET_STAGE.full ||
    (eraSlider === null && stage === SHEET_STAGE.era);
  const isEraSliderShown = eraSlider?.isShown ?? false;
  const isEraSliderHidden = stage === SHEET_STAGE.list && !isEraSliderShown;
  const isEraShown =
    stage === SHEET_STAGE.era ||
    (stage === SHEET_STAGE.list && isEraSliderShown);

  // `closed` の段は取っ手の行の高さ、`era` の段はそれに見出しの行・era スライダー・タグの行の高さを足した高さか、中身の `data-sheet-era-end` の要素の下端に余白を足した高さにする。
  // 枠線の太さは、シートの外形と内側の差で測る。
  function measure() {
    const sheet = sheetRef.current;
    const handleRow = handleRowRef.current;
    const eraContent = eraContentRef.current;

    if (sheet === null || handleRow === null) {
      return;
    }

    const closed =
      handleRow.offsetHeight + sheet.offsetHeight - sheet.clientHeight;

    // 中身をスクロールした後に測っても `era` の段の高さが縮まないよう、`data-sheet-scroll` の枠がスクロールした分を足す。
    const eraEnd = sheet.querySelector("[data-sheet-era-end]");
    const scrolledPx = eraEnd?.closest("[data-sheet-scroll]")?.scrollTop ?? 0;
    const era =
      eraEnd === null
        ? closed +
          (headingRowRef.current?.offsetHeight ?? 0) +
          (eraContent?.offsetHeight ?? 0) +
          (tagFilterRowRef.current?.offsetHeight ?? 0)
        : eraEnd.getBoundingClientRect().bottom -
          sheet.getBoundingClientRect().top +
          scrolledPx +
          ERA_END_GAP_PX;

    setMeasured((previous) =>
      previous.closed === closed && previous.era === era
        ? previous
        : { closed, era },
    );
  }

  // 測った値が変わらなければ state を変えないので、描画のたびに測っても再描画を繰り返さない。
  useLayoutEffect(measure);

  // biome-ignore lint/correctness/useExhaustiveDependencies: measure は毎回作り直す関数で、画面の大きさが変わるたびに測り直す。
  useEffect(() => {
    setIsAnimated(true);
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, []);

  // 隠しているシートの高さで地図の余白を変えないよう、出しているときだけ渡す。
  useLayoutEffect(() => {
    if (isShown) {
      onTargetHeightChange(getTargetHeight(stage, measured));
    }
  }, [isShown, stage, measured, onTargetHeightChange]);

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
        heightPx: getTargetHeight(stop, measured),
      })),
    getHeightStyle: (stop) => getHeightStyle(stop, measured),
    onStageChange,
  });

  /** `list` の段で era スライダーを隠している間だけ、見出しの行の右端に出る、スライダーを出し直すボタン。 */
  const restoreEraSliderButton = isEraSliderHidden &&
    eraSlider?.hasRestoreButton && (
      <button
        type="button"
        aria-label={`時代を変える（${eraSlider.windowLabel}）`}
        onClick={() => eraSlider.onShownChange(true)}
        className="flex cursor-pointer items-center gap-1.5 rounded-full bg-point/10 px-3 py-1.5 text-[0.8125rem] font-medium text-point tabular-nums hover:bg-point/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
      >
        <HistoryIcon className="size-4" />
        {eraSlider.windowLabel}
      </button>
    );

  // 囲む `SheetSwap` が高さを渡している間は、段の高さでなくその高さを取る。
  const heightStyle = swapHeight ?? getHeightStyle(stage, measured);

  return (
    <aside
      ref={sheetRef}
      aria-label={label}
      data-testid={testId}
      data-bottom-sheet
      data-stage={stage}
      style={{ height: heightStyle }}
      className={`flex min-h-0 flex-col overflow-hidden rounded-t-box border border-b-0 border-rule bg-paper font-body text-ink shadow-sm ${isAnimated ? "transition-[height] duration-(--duration-sheet) ease-sheet motion-reduce:transition-none" : ""}`}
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
          aria-expanded={stage !== SHEET_STAGE.closed}
          aria-controls={bodyId}
          onClick={(event) => {
            if (event.detail === 0) {
              onStageChange(nextSheetStage(stage, stages));
            }
          }}
          className="flex h-5 w-full items-start justify-center px-4 pt-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
        >
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-rule" />
          <span className="sr-only">{label}</span>
        </button>
      </div>

      {/* 幅が足りない端末では、era スライダーを出し直すボタンを次の行へ送る。 */}
      {(modeSwitch !== null || restoreEraSliderButton) && (
        <div
          ref={headingRowRef}
          data-sheet-region
          data-open={stage !== SHEET_STAGE.closed}
          className="flex flex-none flex-wrap items-center justify-between gap-2 px-4 pb-2"
        >
          {modeSwitch}
          {restoreEraSliderButton}
        </div>
      )}

      {/* `full` の段と、`list` の段で隠す設定のときは、領域の高さを 0 にする。
          `closed` の段は 0 にせず、シートの高さが隠す。 */}
      {eraSlider !== null && (
        <div
          data-sheet-region
          data-sheet-era
          data-open={isEraShown}
          data-expanded={
            stage !== SHEET_STAGE.full &&
            !(stage === SHEET_STAGE.list && !isEraSliderShown)
          }
        >
          <div className="min-h-0 overflow-hidden">
            <div
              ref={eraContentRef}
              data-sheet-horizontal
              className="px-5 pb-3"
            >
              {eraSlider.slider}
            </div>
          </div>
        </div>
      )}

      {/* touch-pan-y は、シートの上のピンチでページが拡大されないよう、縦のスクロール以外のタッチの動作を外す指定で、タグの行と中身の領域の両方に付ける。 */}
      {tagFilter !== undefined && (
        <div
          ref={tagFilterRowRef}
          data-sheet-region
          data-open={stage !== SHEET_STAGE.closed}
          className="flex-none touch-pan-y"
        >
          {tagFilter}
        </div>
      )}

      <div
        id={bodyId}
        data-sheet-region
        data-open={isListShown}
        className="flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden"
      >
        {children}
      </div>
    </aside>
  );
}
