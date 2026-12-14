"use client";

/**
 * 地図のクリックで当たった代表点かクラスターが持つシリーズを候補に決め、候補の一覧が指す位置の状態を持つフックを置く。
 *
 * 2 シリーズ以上を持つクラスターを押すと、そのクラスターを地図の中央より少し下へ動かす。
 * 候補の一覧がクラスターの上に出ても、ヘッダーに隠れず、スマホの幅のシートにも重ならない高さを空けるためである。
 */

import { type RefObject, useCallback, useEffect, useState } from "react";
import type {
  MapLayerMouseEvent,
  MapRef,
  ViewStateChangeEvent,
} from "react-map-gl/maplibre";
import { listTargetsUnder } from "@/components/map/points-under";
import { withProjectedAnchor } from "@/components/map/project-anchor";
import {
  nearestTargetOf,
  type ScreenPoint,
} from "@/lib/map/overlap-candidates";
import type { Series, SeriesList } from "@/lib/schema/series";

/**
 * 重なった代表点を地図の中央から下へずらして置く距離（px）。
 * 代表点の上に出る候補の一覧が収まる高さを空ける。
 */
const OVERLAP_POINT_OFFSET_PX = 100;

/** 重なった代表点へ地図の中心を移すのにかける時間（ミリ秒）。 */
const OVERLAP_PAN_DURATION_MS = 400;

/**
 * 候補の一覧が指す重なった代表点。
 * `anchor` は代表点の画面上の位置で、地図が動くたびに更新する。
 */
type OverlapState = {
  seriesIds: string[];
  coordinates: [number, number];
  anchor: ScreenPoint;
};

/** 候補の一覧を描くのに要る値。 */
export type OverlapView = {
  /** 当たったクラスターが持つシリーズ。 */
  candidates: Series[];
  /** 候補の一覧が指す代表点の、画面上の位置。 */
  anchor: ScreenPoint;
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
   * クリックが当たった feature（単独の代表点かクラスター）のうち、押した位置に最も近い 1 件が持つシリーズ id を返す。
   * 2 件以上（クラスター）なら、候補の一覧を開いてクラスターを中央より少し下へ動かす。
   * 1 件以下なら、開いている候補の一覧を閉じる。
   */
  function openCandidatesAt(event: MapLayerMouseEvent): string[] {
    const map = mapRef.current;
    const target = nearestTargetOf(
      event.point,
      map === null ? [] : listTargetsUnder(map, event),
    );
    const seriesIds = target?.seriesIds ?? [];

    if (seriesIds.length < 2 || map === null || target === undefined) {
      setOverlap(null);

      return seriesIds;
    }

    setOverlap({
      seriesIds,
      coordinates: target.coordinates,
      anchor: { x: target.x, y: target.y },
    });
    map.easeTo({
      center: target.coordinates,
      offset: [0, OVERLAP_POINT_OFFSET_PX],
      duration: OVERLAP_PAN_DURATION_MS,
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
          candidates: overlap.seriesIds.flatMap((seriesId) => {
            const found = seriesList.find((series) => series.id === seriesId);

            return found === undefined ? [] : [found];
          }),
          anchor: overlap.anchor,
        };

  return { view, openCandidatesAt, close, closeOnUserMove, updateAnchor };
}
