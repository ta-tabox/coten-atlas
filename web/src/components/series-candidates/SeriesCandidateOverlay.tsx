"use client";

/**
 * 重なった代表点の候補の一覧の吹き出しを、代表点の上か下に置く位置決めの枠を描く。
 * 吹き出しの中身は `SeriesCandidateCard` が描き、この枠は位置と大きさの測定だけを持つ。
 */

import { useLayoutEffect, useRef, useState } from "react";
import SeriesCandidateCard from "@/components/series-candidates/SeriesCandidateCard";
import type { EdgeClearance } from "@/lib/anchor/edge-clearance";
import {
  CANDIDATE_CARD_WIDTH_PX,
  CANDIDATE_LIST_MAX_HEIGHT_PX,
  getCandidateArrowLeft,
  getCandidateCardLeft,
  getCandidateCardPlacement,
} from "@/lib/map/candidate-card";
import type { ScreenPoint } from "@/lib/map/overlap-candidates";
import type { Series } from "@/lib/schema/series";

/**
 * 吹き出しの辺を、代表点の中心から離す距離（px）。
 * 辺から突き出す矢印の先が、円（半径 6px）に重ならず、円との間に余白が残るようにする。
 */
const CANDIDATE_ARROW_GAP_PX = 22;

type SeriesCandidateOverlayProps = {
  candidates: Series[];
  /** 吹き出しが指す代表点の、地図の左上からの位置。 */
  anchor: ScreenPoint;
  clearance: EdgeClearance;
  onSelect: (seriesId: string) => void;
  onClose: () => void;
};

/**
 * `SeriesCandidateCard` を、`anchor` の代表点の上か下に、矢印がその点を指すように絶対配置して描く。
 * 上に使える高さが吹き出しに足りなければ代表点の下へ置き、どちらにも足りなければ広い方へ置いて一覧の高さを縮める。
 */
export default function SeriesCandidateOverlay({
  candidates,
  anchor,
  clearance,
  onSelect,
  onClose,
}: SeriesCandidateOverlayProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(0);
  const left = getCandidateCardLeft(anchor.x, {
    start: clearance.left,
    end: window.innerWidth - clearance.right,
  });
  const { side, top, maxHeightPx } = getCandidateCardPlacement({
    pointY: anchor.y,
    cardHeight,
    gap: CANDIDATE_ARROW_GAP_PX,
    clearance,
    viewportHeight: window.innerHeight,
  });

  // 位置は高さから決まるので、描画の前に高さを測って置き直す。
  // 置き場所に合わせて縮めた後の高さでなく、内容の高さ（`CANDIDATE_LIST_MAX_HEIGHT_PX` まで）を測るので、縮めたことで上下の判定が揺れない。
  // biome-ignore lint/correctness/useExhaustiveDependencies: 高さが変わるのは候補が変わったときだけで、同じ高さなら状態は変わらない。
  useLayoutEffect(() => {
    const list = ref.current?.querySelector<HTMLElement>(
      "[data-candidate-list]",
    );
    // scrollHeight は枠線（上下 1px ずつ）を含まない。
    const height = Math.min(
      CANDIDATE_LIST_MAX_HEIGHT_PX,
      list ? list.scrollHeight + list.offsetHeight - list.clientHeight : 0,
    );

    // 親の描画のたびに別の配列が渡るので、同じ高さなら状態を変えて再描画させない。
    setCardHeight((current) => (current === height ? current : height));
  }, [candidates]);

  return (
    <div
      ref={ref}
      className={`absolute z-(--z-map-floating) ${side === "above" ? "-translate-y-full" : ""}`}
      style={{ left, top, width: CANDIDATE_CARD_WIDTH_PX }}
    >
      <SeriesCandidateCard
        candidates={candidates}
        arrowLeftPx={getCandidateArrowLeft(anchor.x, left)}
        side={side}
        maxHeightPx={maxHeightPx}
        onSelect={onSelect}
        onClose={onClose}
      />
    </div>
  );
}
