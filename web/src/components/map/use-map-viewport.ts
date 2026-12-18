"use client";

/**
 * 地図の視野の余白を、一覧パネル・詳細カード・ヘッダー・シートに隠れる幅に合わせて地図へ渡し、選んだシリーズの代表点へ地図の中心を移すフックを置く。
 * どのシリーズを選ぶか・パネルとカードとシートをどう開くかは持たず、`MapCanvas` が持つ。
 *
 * 代表点への移動が余白を渡した後に、同じ余白だけの移動が重なると代表点への移動が打ち切られるので、余白の同期と代表点への移動は、最後に視野へ渡した余白（`appliedPadding`）を共有する。
 */

import { type RefObject, useEffect, useRef } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { getDelayedEasing } from "@/lib/map/camera-easing";
import { listHeightPx } from "@/lib/map/sheet";
import { MOTION_TOKENS } from "@/lib/motion/tokens";

/** 選んだシリーズの代表点へ、地図の中心を移すのにかける時間（ミリ秒）。 */
const PAN_DURATION_MS = 1200;

/**
 * 選んだシリーズの代表点へ地図を移し始めるまでの待ち時間（ミリ秒）。
 *
 * 選んだ点のアニメーションを止まった地図の上で見せてから移すので、そのアニメーションの時間と同じにする。
 */
const PAN_DELAY_MS = MOTION_TOKENS["duration-tap"];

/** 地図の中心を代表点へ移す動きの、`PAN_DELAY_MS` だけ待ってから進むイージング。 */
const PAN_EASING = getDelayedEasing(PAN_DELAY_MS, PAN_DURATION_MS);

/** 一覧パネルと詳細カードの開閉に合わせて地図の視野をずらすのにかける時間（ミリ秒）。 */
const PADDING_DURATION_MS = 300;

/** 地図の視野の上・左・右・下の余白（px）。 */
type ViewPadding = {
  top: number;
  left: number;
  right: number;
  bottom: number;
};

/** 視野の余白を決める、画面の幅と、一覧パネル・詳細カード・シートの開き方。 */
type ViewPaddingInputs = {
  isDesktop: boolean;
  isPanelOpen: boolean;
  isDetailCardOpen: boolean;
  sheetTargetHeightPx: number;
};

type UseMapViewportArgs = ViewPaddingInputs & {
  mapRef: RefObject<MapRef | null>;
  /**
   * true の間は、余白が変わっても地図へ渡さず、地図を動かさない。
   * false に戻ったときに、その時点の余白を渡す。
   */
  isPaddingLocked: boolean;
};

/**
 * 地図の視野から、一覧パネルに隠れる左の幅・詳細カードに隠れる右の幅・ヘッダーに隠れる上の高さ・シートに隠れる下の高さを除く余白（px）を返す。
 * デスクトップの幅では左と右だけを、スマホの幅では上と下だけを 0 でなくする。
 */
export function getViewPadding({
  isDesktop,
  isPanelOpen,
  isDetailCardOpen,
  sheetTargetHeightPx,
}: ViewPaddingInputs): ViewPadding {
  if (!isDesktop) {
    return {
      top: HEADER_HEIGHT_PX,
      left: 0,
      right: 0,
      bottom: sheetTargetHeightPx,
    };
  }

  return {
    top: 0,
    left: isPanelOpen ? PANEL_RIGHT_EDGE_PX : 0,
    right: isDetailCardOpen ? DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX : 0,
    bottom: 0,
  };
}

/** 二つの余白（`a`・`b`）の上・左・右・下がすべて等しければ true を返す。 */
function isSamePadding(a: ViewPadding, b: ViewPadding): boolean {
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.right === b.right &&
    a.bottom === b.bottom
  );
}

/**
 * 画面の幅と、一覧パネル・詳細カード・シートの開き方から視野の余白（`viewPadding`）を求め、変わるたびに地図へ渡す。
 * 返す `syncPadding` は余白を即座に渡し直す操作で、地図を読み込んだ直後に呼ぶ。
 * 返す `panToSelection` は、選んだ直後に開く詳細カードと `list` の段のシートに隠れない領域の中央へ、`center` を移す。
 *
 * `initialViewState` は最初の描画にしか効かないので、開閉・段・幅の変化は `easeTo` で視野へ渡す。
 */
export function useMapViewport({
  mapRef,
  isPaddingLocked,
  isDesktop,
  isPanelOpen,
  isDetailCardOpen,
  sheetTargetHeightPx,
}: UseMapViewportArgs): {
  viewPadding: ViewPadding;
  syncPadding: () => void;
  panToSelection: (center: [number, number]) => void;
} {
  const viewPadding = getViewPadding({
    isDesktop,
    isPanelOpen,
    isDetailCardOpen,
    sheetTargetHeightPx,
  });
  const appliedPadding = useRef(viewPadding);

  /** 現在の余白が、最後に視野へ渡した余白と違えば、`duration` ミリ秒かけて視野へ渡す。 */
  function applyPadding(duration: number): void {
    if (isPaddingLocked || isSamePadding(viewPadding, appliedPadding.current)) {
      return;
    }

    appliedPadding.current = viewPadding;
    mapRef.current?.easeTo({
      padding: viewPadding,
      duration,
    });
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: applyPadding は毎回作り直す関数で、余白を決める値を依存に並べる。
  useEffect(() => {
    applyPadding(PADDING_DURATION_MS);
  }, [
    isPaddingLocked,
    viewPadding.top,
    viewPadding.left,
    viewPadding.right,
    viewPadding.bottom,
  ]);

  /** `center` を、選んだ後に開く詳細カードと `list` の段のシートを除いた領域の中央へ移す。 */
  function panToSelection(center: [number, number]): void {
    // 詳細カードとスマホの幅の `list` の段のシートは選択の後の描画で開くので、開いた後の余白を移動と同時に渡す。
    const padding = getViewPadding({
      isDesktop,
      isPanelOpen,
      isDetailCardOpen: true,
      sheetTargetHeightPx: listHeightPx(window.innerHeight),
    });

    appliedPadding.current = padding;
    mapRef.current?.easeTo({
      center,
      padding,
      duration: PAN_DELAY_MS + PAN_DURATION_MS,
      easing: PAN_EASING,
    });
  }

  return {
    viewPadding,
    syncPadding: () => applyPadding(0),
    panToSelection,
  };
}
