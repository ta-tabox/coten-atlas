"use client";

/**
 * 地図の押した位置で重なった代表点のシリーズを、選び分ける一覧の吹き出しとして描く。
 * 吹き出しの上か下の辺から出る矢印が、重なった代表点を指す。
 * 見出しも閉じるボタンも持たず、閉じる操作は枠の外の押下と Escape キーが担う。
 *
 * 選択は保持せず、行の押下は `onSelect`、閉じる操作は `onClose` で返す。
 */

import { useEffect, useRef } from "react";
import {
  PRESS_WAIT_MS,
  useDelayedPress,
} from "@/components/motion/use-delayed-press";
import SeriesCandidateRow from "@/components/series-candidates/SeriesCandidateRow";
import type { Series } from "@/lib/schema/series";

type SeriesCandidateCardProps = {
  /** 押した位置に近い順の候補。 */
  candidates: Series[];
  /** 矢印の先の、吹き出しの左端からの水平位置（px）。 */
  arrowLeftPx: number;
  /**
   * 矢印を出す辺。
   * `above` なら下辺から、`below` なら上辺から出す。
   */
  side: "above" | "below";
  /** 一覧の高さの上限（px）。 */
  maxHeightPx: number;
  onSelect: (seriesId: string) => void;
  onClose: () => void;
};

/**
 * `candidates` を一覧パネルの行と同じ見た目で、角丸と罫線の吹き出しに並べる。
 * 高さは `maxHeightPx` までで、それを超える候補は吹き出しの中でスクロールする。
 * 行を押すと、動きが見えるよう `PRESS_WAIT_MS` 待ってから `onSelect` を呼び、待つ間に吹き出しを縮めて消す。
 * 動きを減らす設定（`prefers-reduced-motion`）の端末では待たずに呼ぶ。
 * 吹き出しの外を押すか Escape キーを押すと `onClose` を呼び、待っている `onSelect` は呼ばない。
 *
 * 吹き出しの外の押下は地図のクリックより先に届くので、地図の上を押したときも選択を変えずに閉じてから、地図のクリックが新しい候補を決める。
 */
export default function SeriesCandidateCard({
  candidates,
  arrowLeftPx,
  side,
  maxHeightPx,
  onSelect,
  onClose,
}: SeriesCandidateCardProps) {
  const cardRef = useRef<HTMLElement>(null);

  // 待っている間に押した別の行を受けないので、行は波を出さない。
  // 待っている間は、選択が移る時点で消え終わるよう吹き出しを消す動きを付ける。
  const { isWaiting: isLeaving, press: pressRow } = useDelayedPress(onSelect);

  useEffect(() => {
    function closeOnOutsidePress(event: PointerEvent): void {
      if (!cardRef.current?.contains(event.target as Node)) {
        onClose();
      }
    }

    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  return (
    <aside
      ref={cardRef}
      aria-label="重なっているシリーズ"
      data-leaving={isLeaving}
      // 消える動きは選択を待つ時間いっぱいに引き延ばし、選択が移る時点で消え終える。
      style={
        isLeaving ? { animationDuration: `${PRESS_WAIT_MS}ms` } : undefined
      }
      className={`relative ${side === "above" ? "origin-bottom" : "origin-top"} font-body text-ink motion-reduce:animate-none ${isLeaving ? "animate-panel-out" : "animate-panel-in"}`}
    >
      <ul
        data-candidate-list
        style={{ maxHeight: maxHeightPx }}
        className="overflow-y-auto stable-scrollbar rounded-box border border-rule bg-paper py-1 shadow-sm"
      >
        {candidates.map((series) => (
          <li key={series.id}>
            <SeriesCandidateRow series={series} onPress={pressRow} />
          </li>
        ))}
      </ul>
      {/* 吹き出しの下辺か上辺から代表点を指す矢印。 */}
      {/* 矢印の大きさを変えるときは、`SeriesCandidateOverlay` の `CANDIDATE_ARROW_GAP_PX` と、下の `left` の計算に使う矢印の半幅も合わせる。 */}
      <span
        aria-hidden="true"
        data-candidate-arrow
        style={{ left: arrowLeftPx - 6 }}
        className={`absolute size-3 rotate-45 border-rule bg-paper ${side === "above" ? "-bottom-1.5 border-r border-b" : "-top-1.5 border-t border-l"}`}
      />
    </aside>
  );
}
