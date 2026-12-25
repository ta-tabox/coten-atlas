"use client";

/**
 * 年表をスクロールしたときに、上端に留まった横棒と、留まった要素の下に隠れ始めたカードと行へ属性を付けるフックを置く。
 * 留める位置と、属性の付いた要素の見た目は持たず、年表の部品が持つ。
 */

import { type RefObject, useLayoutEffect } from "react";

/** 端数を持つスクロールの位置で、接しているだけの要素を重なったと判定しないための差（px）。 */
const TOLERANCE_PX = 1;

type UseStuckBarArgs = {
  /**
   * 年表の横棒と行を入れた要素。
   * 中の `data-timeline-row` を持つ要素を、行として扱う。
   */
  plotRef: RefObject<HTMLElement | null>;
  /** 上端に留まる横棒で、スクロールしていなければ `cardRef` の上端に重なる。 */
  barRef: RefObject<HTMLElement | null>;
  /** 横棒を上端に持つ、選択中のシリーズのカード。 */
  cardRef: RefObject<HTMLElement | null>;
  /**
   * 上端に留まる要素のうち一番下にあり、行がその下端から隠れていく要素。
   * カードを留めないなら `barRef` と同じ要素にする。
   */
  coverRef: RefObject<HTMLElement | null>;
  /** 選択中のシリーズの id で、変わると属性を付け直す。 */
  selectedSeriesId: string;
};

/**
 * 横棒がカードから離れて上端に留まっている間は、横棒に `data-stuck` を、カードに `data-clipping` を付け、外れたら消す。
 * 上端が `coverRef` の下に隠れた行にも `data-clipping` を付け、外れたら消す。
 *
 * スクロールのたびに React で描き直さないよう、属性は DOM へ直に付ける。
 */
export function useStuckBar({
  plotRef,
  barRef,
  cardRef,
  coverRef,
  selectedSeriesId,
}: UseStuckBarArgs): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 別のシリーズへ移ると行が入れ替わるので、id が変わったときにも付け直す。
  useLayoutEffect(() => {
    function sync(): void {
      const plot = plotRef.current;
      const bar = barRef.current;
      const card = cardRef.current;
      const cover = coverRef.current;

      if (plot === null || bar === null || card === null || cover === null) {
        return;
      }

      const barTop = bar.getBoundingClientRect().top;
      const coverBottom = cover.getBoundingClientRect().bottom;
      const isStuck = card.getBoundingClientRect().top < barTop - TOLERANCE_PX;

      bar.toggleAttribute("data-stuck", isStuck);
      card.toggleAttribute("data-clipping", isStuck);

      for (const row of plot.querySelectorAll("[data-timeline-row]")) {
        row.toggleAttribute(
          "data-clipping",
          row.getBoundingClientRect().top < coverBottom - TOLERANCE_PX,
        );
      }
    }

    sync();

    // 年表を入れた枠のスクロールは window まで泡立たないので、capture で受ける。
    window.addEventListener("scroll", sync, { capture: true, passive: true });
    window.addEventListener("resize", sync);

    return () => {
      window.removeEventListener("scroll", sync, { capture: true });
      window.removeEventListener("resize", sync);
    };
  }, [plotRef, barRef, cardRef, coverRef, selectedSeriesId]);
}
