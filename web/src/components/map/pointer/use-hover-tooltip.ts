"use client";

/**
 * マウスがホバーしている代表点のシリーズと、ツールチップが指す画面上の位置の状態を持つフックを置く。
 * タッチの入力はホバーとみなさないので、タッチの入力の間はツールチップが出ない。
 *
 * 重なった代表点の選び分けは持たない。
 * ホバーした位置の feature は、クリックと同じ関数（`findTargetUnder`）で 1 件に決め、その feature が持つシリーズを出す。
 *
 * 代表点にホバーしてから出すまでの待ち時間は `useTooltipDelay` が計り、ツールチップが出ている間に隣の代表点へ移ったときは待たず出す。
 *
 * タッチの押下の後にブラウザが送る互換のマウスイベントは `pointerType` を持たないので、地図のイベントだけではタッチと見分けられない。
 * そこで直近のポインターの入力を window で見て、タッチだった間はツールチップを出さない。
 */

import { type RefObject, useEffect, useRef, useState } from "react";
import type {
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import {
  findTargetUnder,
  isTouchEvent,
} from "@/components/map/pointer/targets-under";
import { withProjectedAnchor } from "@/components/map/project-anchor";
import { useTooltipDelay } from "@/components/tooltip/use-tooltip-delay";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";
import type { Series, SeriesList } from "@/lib/schema/series";

/**
 * マウスがホバーしている代表点。
 * `anchor` は代表点の画面上の位置で、地図が動くたびに更新する。
 */
type HoverState = {
  seriesIds: string[];
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/** ツールチップを描くのに要る値。 */
export type HoverView = {
  /** ホバーした feature（単独の代表点かクラスター）が持つシリーズ。 */
  series: Series[];
  /** ツールチップが指す代表点の、画面上の位置。 */
  anchor: ScreenPoint;
};

type UseHoverTooltipArgs = {
  mapRef: RefObject<MapRef | null>;
  seriesList: SeriesList;
};

/**
 * マウスがホバーしている代表点の状態を持ち、地図のマウスの移動と地図の移動から更新する。
 * `view` はツールチップを出すときだけ値を持ち、出さないときは null である。
 */
export function useHoverTooltip({ mapRef, seriesList }: UseHoverTooltipArgs) {
  const [hover, setHover] = useState<HoverState | null>(null);

  // 待っているツールチップの対象。
  // 同じ代表点の上でマウスが動くたびに待ち直すと、動き続ける限りツールチップが出ないので、対象が変わるまで待ちを続ける。
  const pending = useRef<HoverState | null>(null);
  const delay = useTooltipDelay();
  const lastPointerType = useRef<string>("mouse");

  // タッチの押下のあとに続くマウスイベントを、マウスの移動と取り違えない。
  useEffect(() => {
    function remember(event: PointerEvent): void {
      lastPointerType.current = event.pointerType;
    }

    window.addEventListener("pointerdown", remember, true);
    window.addEventListener("pointermove", remember, true);

    return () => {
      window.removeEventListener("pointerdown", remember, true);
      window.removeEventListener("pointermove", remember, true);
    };
  }, []);

  function cancelPending(): void {
    delay.cancel();
    pending.current = null;
  }

  /** 待っているツールチップを取りやめ、出ているツールチップを消す。 */
  function clear(): void {
    cancelPending();

    if (hover !== null) {
      delay.markHidden();
    }

    setHover(null);
  }

  /** `target` のツールチップを出し、`target` の代表点の位置を地図から取り直す。 */
  function show(target: HoverState): void {
    cancelPending();

    const map = mapRef.current;

    setHover(map === null ? target : withProjectedAnchor(target, map));
  }

  /**
   * マウスの位置の代表点のツールチップを出す。
   * 出ていないときは `useTooltipDelay` の待ちが明けてから出し、代表点が無い位置とタッチの入力の間は消す。
   */
  function showTooltipAt(event: MapLayerMouseEvent): void {
    const map = mapRef.current;
    const target =
      map === null || isTouchEvent(event) || lastPointerType.current === "touch"
        ? null
        : findTargetUnder(map, event);

    if (target === null) {
      clear();

      return;
    }

    const { seriesIds } = target;
    const nextHover: HoverState = {
      seriesIds,
      coordinates: target.coordinates,
      anchor: { x: target.x, y: target.y },
    };
    const key = seriesIds.join();

    if (hover !== null) {
      if (
        hover.seriesIds.join() !== key ||
        hover.anchor.x !== target.x ||
        hover.anchor.y !== target.y
      ) {
        show(nextHover);
      }

      return;
    }

    if (pending.current?.seriesIds.join() === key) {
      pending.current = nextHover;

      return;
    }

    cancelPending();
    pending.current = nextHover;
    delay.start(() => {
      if (pending.current !== null) {
        show(pending.current);
      }
    });
  }

  /** 利用者の操作で地図が動き始めたとき、ツールチップを消す。 */
  function clearOnUserMove(event: ViewStateChangeEvent): void {
    if (event.originalEvent !== undefined) {
      clear();
    }
  }

  /** 地図が動くたびに、ツールチップが指す代表点の画面上の位置を取り直す。 */
  function updateAnchor(): void {
    const map = mapRef.current;

    if (map === null) {
      return;
    }

    setHover((current) => {
      if (current === null) {
        return null;
      }

      return withProjectedAnchor(current, map);
    });
  }

  const view: HoverView | null =
    hover === null
      ? null
      : {
          series: hover.seriesIds.flatMap((seriesId) => {
            const found = seriesList.find((series) => series.id === seriesId);

            return found === undefined ? [] : [found];
          }),
          anchor: hover.anchor,
        };

  return { view, showTooltipAt, clear, clearOnUserMove, updateAnchor };
}
