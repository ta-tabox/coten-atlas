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
  createContext,
  type ReactNode,
  useCallback,
  useContext,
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
  fitFullHeightPx,
  fullHeightPx,
  listHeightPx,
  nextSheetStage,
  SHEET_FULL_TOP_REM,
  SHEET_LIST_RATIO,
  SHEET_STAGE,
  type SheetStage,
} from "@/lib/map/sheet";

/** シートの見出しの行の下へ出す era スライダーと、`list` と `full` の段でスライダーを隠す・出し直す設定。 */
export type BottomSheetEraSlider = {
  slider: ReactNode;
  /** `list` と `full` の段で era スライダーを隠しているとき、出し直すボタンに表示する、カレントウィンドウの年の範囲の文字。 */
  windowLabel: string;
  /**
   * `list` と `full` の段で era スライダーを出すか。
   * `era` の段では常に出し、`closed` の段では出さない。
   */
  isShown: boolean;
  onShownChange: (isShown: boolean) => void;
  /**
   * `list` と `full` の段で era スライダーを隠しているときに、見出しの行の右端へスライダーを出し直すボタンを出すか。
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
   * `era` の段と、`list` と `full` の段で出す設定のときに、取っ手の下へ出す era スライダー。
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
  /**
   * `data-sheet-content-end` の要素を持てば、`data-sheet-content-end` の要素の下端までが収まるとき、`full` の段の高さを中身に合わせて低くする。
   * `data-sheet-content-end` の要素より上の中身を、囲むシートを描き直さずに変える部品は、`useMeasureSheet` の関数で測り直す。
   */
  children: ReactNode;
};

/**
 * 描いた要素を測った、シートの高さ（px）。
 * CSS の transition は `height: auto` から動かせないので、中身で決まる段の高さも数値で持つ。
 */
type MeasuredHeights = {
  closed: number;
  era: number;
  /** 中身をすべて見せる高さで、`data-sheet-content-end` の要素が無ければ null。 */
  content: number | null;
  /** `content` が、`full` の段の高さの上限を超えるか。 */
  isContentOverflowing: boolean;
};

const MeasureSheetContext = createContext<() => void>(() => {});

/**
 * 囲んでいるシートの、中身で決まる段の高さを測り直す関数を返す。
 * `BottomSheet` の外では、何もしない関数を返す。
 */
export function useMeasureSheet(): () => void {
  return useContext(MeasureSheetContext);
}

/** `element` を囲むシートの中身が、`full` の段の高さの上限に収まらないと測られていれば true を返す。 */
export function isSheetContentOverflowing(element: Element): boolean {
  return element.closest("[data-sheet-content-overflow]") !== null;
}

/** シートの高さ（px）を書く、ルート要素の CSS の変数の名前で、`globals.css` の出典表記の位置が読む。 */
const SHEET_HEIGHT_PROPERTY = "--sheet-height";

/** `era` の段の高さを中身の `data-sheet-era-end` の要素で決めるときに、その要素の下端の下に足す余白（px）。 */
const ERA_END_GAP_PX = 12;

/** いまの画面の大きさで `full` の段が取れる、最も高いシートの高さ（px）を返す。 */
function getMaxFullHeight(): number {
  return fullHeightPx(
    window.innerHeight,
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
}

/**
 * `element` を囲む `data-sheet-scroll` の枠の下に、枠の親の要素が置く余白（px）を返す。
 * 枠か余白が無ければ 0 を返す。
 */
function getGapBelowScroll(element: Element): number {
  const parent = element.closest("[data-sheet-scroll]")?.parentElement;

  return parent
    ? Number.parseFloat(getComputedStyle(parent).paddingBottom) || 0
    : 0;
}

/**
 * `sheet` の上端から `element` の下端までの、中身をスクロールしていないときの高さ（px）を返す。
 * 中身をスクロールした後に測っても高さが縮まないよう、`element` を囲む `data-sheet-scroll` の枠がスクロールした分を足す。
 */
function getHeightToBottom(sheet: Element, element: Element): number {
  const scrolledPx = element.closest("[data-sheet-scroll]")?.scrollTop ?? 0;

  return (
    element.getBoundingClientRect().bottom -
    sheet.getBoundingClientRect().top +
    scrolledPx
  );
}

/**
 * `stage` の段のシートの高さ（px）を返す。
 * `list` の段は画面の高さから、`full` の段は画面の高さと、測っていれば中身の高さから求める。
 */
function getTargetHeight(stage: SheetStage, measured: MeasuredHeights): number {
  if (stage === SHEET_STAGE.list) {
    return listHeightPx(window.innerHeight);
  }

  if (stage === SHEET_STAGE.full) {
    const maxPx = getMaxFullHeight();

    return measured.content === null
      ? maxPx
      : fitFullHeightPx({
          contentPx: measured.content,
          listPx: listHeightPx(window.innerHeight),
          maxPx,
        });
  }

  return stage === SHEET_STAGE.era ? measured.era : measured.closed;
}

/** `list` の段のシートの `height` に渡す値。 */
const LIST_HEIGHT_STYLE = `${SHEET_LIST_RATIO * 100}dvh`;

/** `full` の段のシートの `height` に渡す、最も高い値。 */
const MAX_FULL_HEIGHT_STYLE = `calc(100dvh - ${SHEET_FULL_TOP_REM}rem)`;

/**
 * シートの `height` に渡す値を返す。
 * `list` と `full` の段は、端末の画面の高さの変化に追従するよう `dvh` で渡す。
 */
function getHeightStyle(stage: SheetStage, measured: MeasuredHeights): string {
  if (stage === SHEET_STAGE.list) {
    return LIST_HEIGHT_STYLE;
  }

  if (stage === SHEET_STAGE.full) {
    return measured.content === null
      ? MAX_FULL_HEIGHT_STYLE
      : `clamp(${LIST_HEIGHT_STYLE}, ${measured.content}px, ${MAX_FULL_HEIGHT_STYLE})`;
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
    content: null,
    isContentOverflowing: false,
  });

  // 最初の高さを測るまでは動かさない。
  // 動かすと、最初の描画で高さ 0 から伸びる。
  const [isAnimated, setIsAnimated] = useState(false);

  const isListStage = stage === SHEET_STAGE.list || stage === SHEET_STAGE.full;

  // era スライダーを置かないシートは、`era` の段でも中身の頭を見せる。
  const isListShown =
    isListStage || (eraSlider === null && stage === SHEET_STAGE.era);
  const isEraSliderHidden = isListStage && !(eraSlider?.isShown ?? false);
  const isEraShown = stage !== SHEET_STAGE.closed && !isEraSliderHidden;

  // `closed` の段は取っ手の行の高さ、`era` の段はそれに見出しの行・era スライダー・タグの行の高さを足した高さか、中身の `data-sheet-era-end` の要素の下端に余白を足した高さにする。
  // 枠線の太さは、シートの外形と内側の差で測る。
  const measure = useCallback(() => {
    const sheet = sheetRef.current;
    const handleRow = handleRowRef.current;
    const eraContent = eraContentRef.current;

    if (sheet === null || handleRow === null) {
      return;
    }

    const closed =
      handleRow.offsetHeight + sheet.offsetHeight - sheet.clientHeight;

    const eraEnd = sheet.querySelector("[data-sheet-era-end]");
    const era =
      eraEnd === null
        ? closed +
          (headingRowRef.current?.offsetHeight ?? 0) +
          (eraContent?.offsetHeight ?? 0) +
          (tagFilterRowRef.current?.offsetHeight ?? 0)
        : getHeightToBottom(sheet, eraEnd) + ERA_END_GAP_PX;

    const contentEnd = sheet.querySelector("[data-sheet-content-end]");

    // 端数のまま渡すと、丸めの差で収まる中身に 1px のスクロールが残ることがあるので、切り上げる。
    const content =
      contentEnd === null
        ? null
        : Math.ceil(
            getHeightToBottom(sheet, contentEnd) +
              getGapBelowScroll(contentEnd),
          );
    const isContentOverflowing =
      content !== null && content > getMaxFullHeight();

    setMeasured((previous) =>
      previous.closed === closed &&
      previous.era === era &&
      previous.content === content &&
      previous.isContentOverflowing === isContentOverflowing
        ? previous
        : { closed, era, content, isContentOverflowing },
    );
  }, []);

  // 測った値が変わらなければ state を変えないので、描画のたびに測っても再描画を繰り返さない。
  useLayoutEffect(measure);

  useEffect(() => {
    setIsAnimated(true);
    window.addEventListener("resize", measure);

    return () => window.removeEventListener("resize", measure);
  }, [measure]);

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

  /** `list` と `full` の段で era スライダーを隠している間だけ、見出しの行の右端に出る、スライダーを出し直すボタン。 */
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
      data-sheet-content-overflow={measured.isContentOverflowing || undefined}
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

      {/* シートの高さに収まらない領域は、ドラッグでシートを広げる途中で中身が見えるよう描いたままにし、`inert` でフォーカスと読み上げからだけ外す。 */}
      {/* 幅が足りない端末では、era スライダーを出し直すボタンを次の行へ送る。 */}
      {(modeSwitch !== null || restoreEraSliderButton) && (
        <div
          ref={headingRowRef}
          inert={stage === SHEET_STAGE.closed}
          className="flex flex-none flex-wrap items-center justify-between gap-2 px-4 pb-2"
        >
          {modeSwitch}
          {restoreEraSliderButton}
        </div>
      )}

      {/* `list` と `full` の段で隠す設定のときは、領域の高さを 0 にする。
          `closed` の段は 0 にせず、シートの高さが隠す。 */}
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
          inert={stage === SHEET_STAGE.closed}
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
