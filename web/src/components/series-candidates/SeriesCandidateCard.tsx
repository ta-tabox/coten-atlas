"use client";

/**
 * 地図の押した位置で重なった代表点のシリーズを、選び分ける一覧の吹き出しとして描く。
 * 吹き出しの上か下の辺から出る矢印が、重なった代表点を指す。
 * 見出しも閉じるボタンも持たず、閉じる操作は枠の外の押下と Escape キーが担う。
 *
 * 選択は保持せず、行の押下は `onSelect`、閉じる操作は `onClose` で返す。
 */

import { useEffect, useRef } from "react";
import { useClosingMotion } from "@/components/motion/presence/use-closing-motion";
import {
  PRESS_WAIT_MS,
  useDelayedPress,
} from "@/components/motion/use-delayed-press";
import SeriesCandidateRow from "@/components/series-candidates/SeriesCandidateRow";
import type { AnchorSide } from "@/lib/anchor/anchor-side";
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
  side: AnchorSide;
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
 * 吹き出しの外を押すか Escape キーを押すと、吹き出しを縮めて消す動きが終わってから `onClose` を呼ぶ。
 * 行を押して待っている間にこれらを受けたときは、動きを待たずに `onClose` を呼び、待っている `onSelect` は呼ばない。
 *
 * 吹き出しは矢印の先から広がって現れ、同じ点へ縮んで消える。
 * 地図の上を押したときは、消える動きの途中で、地図のクリックが新しい候補を決める。
 * 呼び出し側は、新しい候補を決めるたびに `key` を変えて、この部品を作り直す。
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
  const { isWaiting, press: pressRow } = useDelayedPress(onSelect);
  const { isClosing, close, finishClosing } = useClosingMotion(onClose);
  const isLeaving = isWaiting || isClosing;

  useEffect(() => {
    // 行を押して待っている間は、選択を取り消すので動きを待たずに閉じる。
    function dismiss(): void {
      if (isWaiting) {
        onClose();
      } else {
        close();
      }
    }

    function closeOnOutsidePress(event: PointerEvent): void {
      if (!cardRef.current?.contains(event.target as Node)) {
        dismiss();
      }
    }

    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        dismiss();
      }
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isWaiting, close, onClose]);

  return (
    <aside
      ref={cardRef}
      aria-label="重なっているシリーズ"
      data-leaving={isLeaving}
      onAnimationEnd={finishClosing}
      // 動きは矢印の先から広がり、同じ点へ縮む。
      // 行を押して消えるときは、選択を待つ時間いっぱいに引き延ばし、選択が移る時点で消え終える。
      style={{
        transformOrigin: `${arrowLeftPx}px ${side === "above" ? "100%" : "0%"}`,
        ...(isWaiting && { animationDuration: `${PRESS_WAIT_MS}ms` }),
      }}
      className={`relative font-body text-ink motion-reduce:animate-none ${isLeaving ? "animate-candidate-out" : "animate-candidate-in"}`}
    >
      <ul
        data-candidate-list
        style={{ maxHeight: maxHeightPx }}
        className="overflow-y-auto stable-scrollbar rounded-box border border-frame bg-paper py-1 shadow-panel"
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
        className={`absolute size-3 rotate-45 border-frame bg-paper ${side === "above" ? "-bottom-1.5 border-r border-b" : "-top-1.5 border-t border-l"}`}
      />
    </aside>
  );
}
