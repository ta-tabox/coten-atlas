"use client";

/**
 * 時代区分を 1 本のトラックに並べ、カレントウィンドウの位置を選ばせる era スライダーの部品を置く。
 * 拡大すると、一部の era（`zoomedEraCount` 個）だけがトラックに入り、左右のボタンと指の送りで表示範囲をずらして細かく選べる。
 *
 * 位置を保持しない。
 * 表示するのは props で受け取った `position` で、動かされた位置は `onPositionChange` で返す。
 * 拡大しているか・表示範囲の左端だけを、この部品が持つ。
 * カレントウィンドウの求め方は `@/lib/era/window`、表示範囲の求め方は `@/lib/era/view`、指の操作の受け方は `./use-era-track-gesture` が担当する。
 *
 * カレントウィンドウの中心が乗る era は、セルの幅を変えずに背景・太字・下線で強調する。
 * セルの幅を変えると、指を止めていても下のセルが動き、指の位置と年の対応が崩れる。
 * `<input type="range">` はキーボードの操作と読み上げだけを受け、画面には出さない。
 *
 * MapLibre の DOM へ入れない理由は docs/adr/20260831-map-dom-boundary.md が正。
 */

import { type ReactNode, useRef, useState } from "react";
import EraSliderIconButton from "@/components/era-slider/EraSliderIconButton";
import EraSliderPanButton from "@/components/era-slider/EraSliderPanButton";
import { useEraTrackGesture } from "@/components/era-slider/use-era-track-gesture";
import ChevronsLeftIcon from "@/components/icons/ChevronsLeftIcon";
import ChevronsRightIcon from "@/components/icons/ChevronsRightIcon";
import CloseIcon from "@/components/icons/CloseIcon";
import ZoomInIcon from "@/components/icons/ZoomInIcon";
import ZoomOutIcon from "@/components/icons/ZoomOutIcon";
import { eraIndexAt, positionToYear, STEPS_PER_ERA } from "@/lib/era/scale";
import {
  FULL_VIEW,
  keepWindowInView,
  panStepOf,
  panViewMinBy,
  type ViewRange,
  viewMinCenteredOn,
  viewPercentOf,
  zoomedSpanOf,
} from "@/lib/era/view";
import {
  type CurrentWindow,
  type CurrentWindowPositions,
  currentWindow,
  currentWindowPositions,
  WINDOW_WIDTH_IN_ERAS,
  windowPositionsOf,
} from "@/lib/era/window";
import { formatTimeRange, formatYearWithoutUnit } from "@/lib/format";
import { type EraList, endYearOf } from "@/lib/schema/era";

const SLIDER_ID = "era-slider";

type EraSliderProps = {
  eras: EraList;
  presentEnd: number;
  position: number;
  onPositionChange: (position: number) => void;
  zoomedEraCount: number;
  /** 閉じる操作が無ければ null で、あるときだけ拡大のボタンの隣に閉じるボタンを置く。 */
  onClose: (() => void) | null;
  /** 固定している窓がどのシリーズの期間かを示す部品で、渡すと帯の見本と「表示中」の代わりに年の範囲の前に置く。 */
  selectionChip: ReactNode | null;
  /**
   * 窓を固定するときに描く年の範囲で、固定しなければ null。
   * 固定している間は `position` から窓を求めず、トラック・つまみ・キーボードの操作を受けない。
   */
  lockedWindow: CurrentWindow | null;
};

/** スライダーが描く窓の、両端の位置と年の範囲の文字。 */
type DrawnWindow = {
  positions: CurrentWindowPositions;
  years: string;
};

/** 描く境目の年 1 つと、トラックの左端から測った、その年を中心に置く位置。 */
type BoundaryLabel = {
  key: string;
  year: number;
  leftPercent: number;
};

/**
 * 窓を固定しているとき、固定した年の範囲（`lockedWindow`）の始まりと終わりの年を、帯の左端（`bandLeft`）と右端（`bandRight`）に置く境目の年として返す。
 * 始まりと終わりが同じ年なら、1 つだけ返す。
 *
 * 固定中は era の区間でなく窓の範囲が意味を持つので、強調した era の両端の年を描くと、帯の年と食い違って見える。
 */
function lockedEdgeLabelsOf(
  lockedWindow: CurrentWindow,
  bandLeft: number,
  bandRight: number,
): BoundaryLabel[] {
  const start = {
    key: "start",
    year: lockedWindow.start,
    leftPercent: bandLeft,
  };

  if (lockedWindow.start === lockedWindow.end) {
    return [start];
  }

  return [
    start,
    { key: "end", year: lockedWindow.end, leftPercent: bandRight },
  ];
}

/**
 * スライダーが描く窓を返す。
 * `lockedWindow` があればその年の範囲を、無ければ `position` の周りの窓を描く。
 */
function drawnWindowOf({
  position,
  eras,
  presentEnd,
  lockedWindow,
}: {
  position: number;
  eras: EraList;
  presentEnd: number;
  lockedWindow: CurrentWindow | null;
}): DrawnWindow {
  if (lockedWindow === null) {
    return {
      positions: currentWindowPositions({ position, eras }),
      years: formatTimeRange(currentWindow({ position, eras, presentEnd })),
    };
  }

  return {
    positions: windowPositionsOf({ window: lockedWindow, eras, presentEnd }),
    years: formatTimeRange(lockedWindow),
  };
}

/** `eras` の `index` 番目の始まりの年を返す。 */
function startYearOf(eras: EraList, index: number): number {
  return eras[index].start;
}

/** 全体を映しているとき、強調した era の始まりと終わりの年を、そのセルの両端の縦線を中心に置く境目の年として返す。 */
function emphasizedEraLabelsOf(
  eras: EraList,
  emphasizedIndex: number,
  presentEnd: number,
): BoundaryLabel[] {
  return [
    {
      key: "start",
      year: startYearOf(eras, emphasizedIndex),
      leftPercent: (emphasizedIndex / eras.length) * 100,
    },
    {
      key: "end",
      year: endYearOf(eras[emphasizedIndex], presentEnd),
      leftPercent: ((emphasizedIndex + 1) / eras.length) * 100,
    },
  ];
}

/** 拡大しているとき、表示範囲の左端と右端の年を、トラックの両端の縦線を中心に置く境目の年として返す。 */
function viewEdgeLabelsOf(
  view: ViewRange,
  eras: EraList,
  presentEnd: number,
): BoundaryLabel[] {
  const yearAt = (position: number) =>
    positionToYear({ position, eras, presentEnd });

  return [
    { key: "start", year: yearAt(view.min), leftPercent: 0 },
    { key: "end", year: yearAt(view.min + view.span), leftPercent: 100 },
  ];
}

/**
 * `eras` の区間を 1 本のトラックに等幅で並べ、`position` の周りのカレントウィンドウを帯で重ねたスライダー。
 * カレントウィンドウは、年の範囲の文字とトラックの上の帯の 2 つで示し、`position` が指す 1 点はつまみで示す。
 */
export default function EraSlider({
  eras,
  presentEnd,
  position,
  onPositionChange,
  zoomedEraCount,
  onClose,
  selectionChip,
  lockedWindow,
}: EraSliderProps) {
  const eraCount = eras.length;
  const maxStep = eraCount * STEPS_PER_ERA;
  const zoomSpan = zoomedSpanOf(eraCount, zoomedEraCount);
  const isLocked = lockedWindow !== null;
  const { positions: windowPositions, years: windowYears } = drawnWindowOf({
    position,
    eras,
    presentEnd,
    lockedWindow,
  });
  const emphasizedIndex = eraIndexAt(
    (windowPositions.start + windowPositions.end) / 2,
    eras,
  );

  const [isZoomed, setIsZoomed] = useState(false);
  const [viewMin, setViewMin] = useState(0);
  const [syncedPosition, setSyncedPosition] = useState(position);

  // キーボードや外部の操作で位置が動いたとき、拡大した表示範囲がカレントウィンドウが表示範囲の外に出ないよう左端を直す。
  // 左右のボタンは位置を動かさないので、窓を範囲の外へずらして見ることはできる。
  if (syncedPosition !== position) {
    setSyncedPosition(position);
    setViewMin(keepWindowInView(viewMin, windowPositions, zoomSpan));
  }

  const view: ViewRange = isZoomed
    ? { min: viewMin, span: zoomSpan }
    : FULL_VIEW;
  const inputRef = useRef<HTMLInputElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const { isDragging, trackHandlers } = useEraTrackGesture({
    trackRef,
    inputRef,
    eraCount,
    stepCount: maxStep,
    view,
    isZoomed,
    windowHalfWidth: WINDOW_WIDTH_IN_ERAS / eraCount / 2,
    onPositionChange,
    onViewMinChange: setViewMin,
  });

  const bandLeft = Math.min(
    Math.max(viewPercentOf(windowPositions.start, view), 0),
    100,
  );
  const bandRight = Math.min(
    Math.max(viewPercentOf(windowPositions.end, view), 0),
    100,
  );
  const thumbPercent = viewPercentOf(position, view);
  const isThumbVisible = !isLocked && thumbPercent >= 0 && thumbPercent <= 100;
  // 固定している間は、トラックとつまみにポインタの操作を渡さない。
  const pointerHandlers = isLocked ? {} : trackHandlers;
  const unlockedLabels = isZoomed
    ? viewEdgeLabelsOf(view, eras, presentEnd)
    : emphasizedEraLabelsOf(eras, emphasizedIndex, presentEnd);
  const boundaryLabels =
    lockedWindow === null
      ? unlockedLabels
      : lockedEdgeLabelsOf(lockedWindow, bandLeft, bandRight);

  function toggleZoom() {
    if (!isZoomed) {
      setViewMin(viewMinCenteredOn(position, zoomSpan));
    }

    setIsZoomed(!isZoomed);
  }

  return (
    <div
      data-testid="era-slider"
      data-dragging={isDragging ? "true" : undefined}
      data-zoomed={isZoomed ? "true" : undefined}
      data-locked={isLocked ? "true" : undefined}
      className="group font-body text-ink"
    >
      {/* 画面にはスライダーの見出しを出さないが、スクリーンリーダーにはスライダーの名前として読ませる。 */}
      <label htmlFor={SLIDER_ID} className="sr-only">
        時代
      </label>

      {/* 選択中は、スマホの幅で 1 行目にチップ、2 行目に年の範囲とボタンを置き、デスクトップの幅ではチップを縮めて 1 行に並べる。 */}
      <div className="mb-2 flex min-h-6.5 flex-wrap items-center gap-x-2 gap-y-1.5 md:flex-nowrap">
        {selectionChip !== null && (
          <div className="flex min-w-0 basis-full md:basis-auto">
            {selectionChip}
          </div>
        )}

        <div className="flex shrink-0 items-baseline gap-1.5">
          {/* 選択中はチップの題名が年の範囲の意味を示すので、帯の見本と「表示中」を出さない。 */}
          {selectionChip === null && (
            <>
              {/* 右の年の範囲が、トラックの上の帯で示す範囲であることを、帯と同じ形の見本で結ぶ。 */}
              <span
                aria-hidden="true"
                className="era-slider-window h-2.75 w-3 shrink-0 self-center rounded-xs"
              />
              <span className="text-[0.75rem] whitespace-nowrap text-ink-muted">
                表示中
              </span>
            </>
          )}
          {/* スライダーの aria-valuetext が同じ範囲を読み上げるので、スクリーンリーダーには重ねて読ませない。 */}
          <p
            aria-hidden="true"
            className="text-[0.8125rem] font-medium whitespace-nowrap text-ink tabular-nums"
          >
            {windowYears}
          </p>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <EraSliderIconButton
            label="表示範囲を拡大して細かく調整する"
            isPressed={isZoomed}
            onClick={toggleZoom}
            icon={
              isZoomed ? (
                <ZoomOutIcon className="size-3.5" />
              ) : (
                <ZoomInIcon className="size-3.5" />
              )
            }
          />

          {onClose !== null && (
            <EraSliderIconButton
              label="時代スライダーを閉じる"
              onClick={onClose}
              icon={<CloseIcon className="size-3.5" />}
            />
          )}
        </div>
      </div>

      {/* つまみと境目の年は、枠の外へはみ出して描くので、トラックの枠とは別の層に置く。 */}
      <div className="relative pb-4.5">
        <div className="era-slider-shell">
          <EraSliderPanButton
            label="表示範囲を過去の方向へずらす"
            isShown={isZoomed}
            isDisabled={viewMin <= 0}
            edge="start"
            icon={<ChevronsLeftIcon className="size-3" />}
            onClick={() =>
              setViewMin(panViewMinBy(viewMin, -panStepOf(eraCount), zoomSpan))
            }
          />

          <div className="relative h-full min-w-0 flex-1">
            {/* ブラウザがトラックの上のタッチをスクロールや拡大に使うと pointercancel が届いて位置が止まるので、touch-none でタッチの既定の動作を止める。 */}
            <div
              ref={trackRef}
              data-testid="era-slider-track"
              className="relative size-full cursor-pointer touch-none overflow-hidden bg-paper select-none group-data-[locked=true]:cursor-not-allowed"
              {...pointerHandlers}
            >
              <ol className="absolute inset-0 m-0 list-none p-0">
                {eras.map((era, index) => {
                  const isEmphasized = index === emphasizedIndex;

                  return (
                    <li
                      key={era.id}
                      data-emphasized={isEmphasized ? "true" : undefined}
                      // 拡大の範囲に応じて位置と幅が連続に変わるので、Tailwind のユーティリティでなく style で渡す。
                      style={{
                        left: `${viewPercentOf(index / eraCount, view)}%`,
                        width: `${100 / eraCount / view.span}%`,
                      }}
                      className="era-slider-cell"
                    >
                      {era.label}
                    </li>
                  );
                })}
              </ol>

              <div
                aria-hidden="true"
                data-testid="era-window-band"
                style={{
                  left: `${bandLeft}%`,
                  width: `${Math.max(0, bandRight - bandLeft)}%`,
                }}
                className="era-slider-window pointer-events-none absolute inset-y-0 z-10 transition-[left,width] duration-200 ease-out-expo group-data-[dragging=true]:transition-none"
              />

              <input
                ref={inputRef}
                id={SLIDER_ID}
                type="range"
                min={0}
                max={maxStep}
                step={1}
                value={Math.round(position * maxStep)}
                aria-valuetext={windowYears}
                disabled={isLocked}
                onChange={(event) => {
                  onPositionChange(Number(event.target.value) / maxStep);
                }}
                className="pointer-events-none absolute inset-0 m-0 size-full opacity-0"
              />
            </div>
          </div>

          <EraSliderPanButton
            label="表示範囲を未来の方向へずらす"
            isShown={isZoomed}
            isDisabled={viewMin >= 1 - zoomSpan}
            edge="end"
            icon={<ChevronsRightIcon className="size-3" />}
            onClick={() =>
              setViewMin(panViewMinBy(viewMin, panStepOf(eraCount), zoomSpan))
            }
          />
        </div>

        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 z-20 h-11.5 transition-[left,right] duration-200 ease-out-expo ${isZoomed ? "inset-x-6" : "inset-x-0"}`}
        >
          {/* つまみは枠の外へはみ出すので、つまみ自身もトラックと同じポインタの操作を受ける。before 擬似要素は、つまみより広く押せる範囲を足す。 */}
          <div
            data-testid="era-slider-thumb"
            // つまみがトラックの両端で枠の外へはみ出さないよう、中心を両端から幅の半分（0.3125rem）より内側に留める。
            style={{
              left: `clamp(0.3125rem, ${thumbPercent}%, calc(100% - 0.3125rem))`,
            }}
            className="era-slider-thumb"
            data-visible={isThumbVisible ? "true" : undefined}
            {...pointerHandlers}
          />
        </div>

        {/* 境目の年は era 名のセルと同じ区間を別の形で示すだけなので、スクリーンリーダーには読ませない。 */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 h-3 text-[0.5625rem] font-medium text-ink-muted/70 tabular-nums transition-[left,right] duration-200 ease-out-expo ${isZoomed ? "inset-x-6" : "inset-x-0"}`}
        >
          {boundaryLabels.map(({ key, year, leftPercent }) => (
            <span
              key={key}
              data-testid="era-boundary-year"
              style={{ left: `${leftPercent}%` }}
              className="absolute top-0 -translate-x-1/2 leading-none whitespace-nowrap transition-[left] duration-200 ease-out-expo group-data-[dragging=true]:transition-none"
            >
              {formatYearWithoutUnit(year)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
