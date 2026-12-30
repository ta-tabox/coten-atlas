"use client";

/**
 * 選んだシリーズの代表点を、一覧パネル・詳細カード・ヘッダー・シートに隠れない領域の中央へ移すフックと、その領域を決める視野の余白を置く。
 * どのシリーズを選ぶか・カードとシートをどう開くかは持たず `useMapSelection` が、一覧パネルの開閉は `MapCanvas` が持つ。
 *
 * 地図を動かすのは代表点へ移すときと地図を読み込んだときだけにするので、パネル・カード・シートを開閉しても余白を地図へ渡さない。
 */

import type { RefObject } from "react";
import type { MapRef } from "react-map-gl/maplibre";
import {
  DETAIL_CARD_LEFT_EDGE_FROM_RIGHT_PX,
  HEADER_HEIGHT_PX,
  PANEL_RIGHT_EDGE_PX,
} from "@/components/screen/panel-layout";
import { readSheetViewport } from "@/components/sheet-height/measure-sheet";
import { getDelayedEasing } from "@/lib/map/camera-easing";
import { toNearestWorldCopy } from "@/lib/map/world-copy";
import { MOTION_TOKENS } from "@/lib/motion/tokens";
import { halfHeightPx } from "@/lib/sheet/sheet-height";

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

/** 地図の視野の上・左・右・下の余白（px）。 */
export type ViewPadding = {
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

/** 大きさが `width`・`height`（px）の地図から余白を除いた、パネルなどに隠れない領域の中央の、地図の左上からの位置（px）を返す。 */
export function getVisibleCenter(
  { top, left, right, bottom }: ViewPadding,
  { width, height }: { width: number; height: number },
): [number, number] {
  return [(left + width - right) / 2, (top + height - bottom) / 2];
}

/**
 * 画面の幅と、一覧パネル・詳細カード・シートの開き方から視野の余白（`viewPadding`）を求めて返す。
 * 返す `syncPadding` は、地図を読み込んだ直後に、その時点の余白を即座に地図へ渡す。
 * 返す `panToSelection` は、選んだ直後に開く詳細カードと `half` の段のシートに隠れない領域の中央へ、`center` を移す。
 * 画面に何か所も現れる `center` のうち、押した点の経度（`pressedLongitude`）に最も近いものを中央へ移し、null なら地図の中心に最も近いものを移す。
 */
export function useMapViewport({
  mapRef,
  isDesktop,
  isPanelOpen,
  isDetailCardOpen,
  sheetTargetHeightPx,
}: UseMapViewportArgs): {
  viewPadding: ViewPadding;
  syncPadding: () => void;
  panToSelection: (
    center: [number, number],
    pressedLongitude: number | null,
  ) => void;
} {
  const viewPadding = getViewPadding({
    isDesktop,
    isPanelOpen,
    isDetailCardOpen,
    sheetTargetHeightPx,
  });

  /** 地図を読み込んだ直後に、最初の描画の後に変わった余白を、移動の時間をかけずに地図へ渡す。 */
  function syncPadding(): void {
    mapRef.current?.easeTo({ padding: viewPadding, duration: 0 });
  }

  /** `center` を、選んだ後に開く詳細カードと `half` の段のシートを除いた領域の中央へ移す。 */
  function panToSelection(
    center: [number, number],
    pressedLongitude: number | null,
  ): void {
    const map = mapRef.current;

    if (map === null) {
      return;
    }

    // 詳細カードとスマホの幅の `half` の段のシートは選択の後の描画で開くので、開いた後の余白を移動と同時に渡す。
    const padding = getViewPadding({
      isDesktop,
      isPanelOpen,
      isDetailCardOpen: true,
      sheetTargetHeightPx: halfHeightPx(readSheetViewport()),
    });

    const currentCenter = map.getCenter();
    const target = toNearestWorldCopy(
      center,
      pressedLongitude ?? currentCenter.lng,
    );
    const from = map.project(currentCenter);
    const to = map.project(target);

    // `easeTo` は渡した経度を現在の中心に近い値へ置き直し、押した場所へ移れないことがあるので、画面上の差分で移す。
    map.panBy([to.x - from.x, to.y - from.y], {
      padding,
      duration: PAN_DELAY_MS + PAN_DURATION_MS,
      easing: PAN_EASING,
    });
  }

  return {
    viewPadding,
    syncPadding,
    panToSelection,
  };
}
