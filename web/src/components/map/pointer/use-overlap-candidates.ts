"use client";

/**
 * 地図のクリックで当たった代表点かクラスターが持つシリーズを候補に決め、候補の一覧が指す位置の状態を持つフックを置く。
 */

import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { withProjectedAnchor } from "@/components/map/pointer/project-anchor";
import { findTargetUnder } from "@/components/map/pointer/targets-under";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";
import type { Series, SeriesList } from "@/lib/schema/series";

/**
 * 候補の一覧が指す重なった代表点。
 * `anchor` は代表点の画面上の位置で、地図が動くたびに更新する。
 */
type OverlapState = {
  id: number;
  seriesIds: string[];
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/** 候補の一覧を描くのに要る値。 */
export type OverlapView = {
  /**
   * 候補の一覧を開くたびに変わる番号。
   * 同じクラスターを開き直したときも変わる。
   */
  id: number;
  /** 当たったクラスターが持つシリーズ。 */
  candidates: Series[];
  /** 候補の一覧が指す代表点の、画面上の位置。 */
  anchor: ScreenPoint;
  /** 候補の一覧が指す代表点の経度で、何か所も現れる同じ代表点のうち押した位置のものを指す。 */
  longitude: number;
};

type UseOverlapCandidatesArgs = {
  mapRef: RefObject<MapRef | null>;
  seriesList: SeriesList;
};

/**
 * 重なった代表点の候補の状態を持ち、地図のクリックと移動から更新する。
 * `view` は候補の一覧を出すときだけ値を持ち、閉じているときは null である。
 */
export function useOverlapCandidates({
  mapRef,
  seriesList,
}: UseOverlapCandidatesArgs) {
  const [overlap, setOverlap] = useState<OverlapState | null>(null);
  const openedCount = useRef(0);
  const close = useCallback(() => setOverlap(null), []);
  const isOpen = overlap !== null;

  // 吹き出しの水平位置は画面の幅から決まるので、幅が変わる回転やリサイズで閉じる。
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    window.addEventListener("resize", close);

    return () => window.removeEventListener("resize", close);
  }, [isOpen, close]);

  /**
   * クリックが当たった feature（単独の代表点かクラスター）の 1 件が持つシリーズ id を返す。
   * 2 件以上（クラスター）なら、地図を動かさずに候補の一覧を開く。
   * 1 件以下なら、開いている候補の一覧を閉じる。
   */
  function openCandidatesAt(event: MapLayerMouseEvent): string[] {
    const map = mapRef.current;
    const target = map === null ? null : findTargetUnder(map, event);
    const seriesIds = target?.seriesIds ?? [];

    if (seriesIds.length < 2 || map === null || target === null) {
      setOverlap(null);

      return seriesIds;
    }

    openedCount.current += 1;
    setOverlap({
      id: openedCount.current,
      seriesIds,
      coordinates: target.coordinates,
      anchor: { x: target.x, y: target.y },
    });

    return seriesIds;
  }

  /**
   * 利用者の操作で地図が動き始めたとき、候補の一覧を閉じる。
   * コードからの移動（余白の調整・選択の移動）では閉じない。
   */
  function closeOnUserMove(event: ViewStateChangeEvent): void {
    if (event.originalEvent !== undefined) {
      close();
    }
  }

  /** 地図が動くたびに、候補の一覧が指す代表点の画面上の位置を取り直す。 */
  function updateAnchor(): void {
    const map = mapRef.current;

    if (map === null) {
      return;
    }

    setOverlap((current) => {
      if (current === null) {
        return null;
      }

      return withProjectedAnchor(current, map);
    });
  }

  const view: OverlapView | null =
    overlap === null
      ? null
      : {
          id: overlap.id,
          candidates: overlap.seriesIds.flatMap((seriesId) => {
            const found = seriesList.find((series) => series.id === seriesId);

            return found === undefined ? [] : [found];
          }),
          anchor: overlap.anchor,
          longitude: overlap.coordinates[0],
        };

  return { view, openCandidatesAt, close, closeOnUserMove, updateAnchor };
}
