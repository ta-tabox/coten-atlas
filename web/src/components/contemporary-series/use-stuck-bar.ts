"use client";

/**
 * 年表をスクロールしたときに、上端に留まった横棒と、その下に隠れ始めた行へ属性を付けるフックを置く。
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
  /** 選択中のシリーズの id で、変わると属性を付け直す。 */
  selectedSeriesId: string;
};

/**
 * 横棒がカードから離れて上端に留まっている間は横棒に `data-stuck` を、上端が横棒の下に隠れた行に `data-clipping` を付け、外れたら消す。
 *
 * スクロールのたびに React で描き直さないよう、属性は DOM へ直に付ける。
 */
export function useStuckBar({
  plotRef,
  barRef,
  cardRef,
  selectedSeriesId,
}: UseStuckBarArgs): void {
  // biome-ignore lint/correctness/useExhaustiveDependencies: 別のシリーズへ移ると行が入れ替わるので、id が変わったときにも付け直す。
  useLayoutEffect(() => {
    function sync(): void {
      const plot = plotRef.current;
      const bar = barRef.current;
      const card = cardRef.current;

      if (plot === null || bar === null || card === null) {
        return;
      }

      const { top: barTop, bottom: barBottom } = bar.getBoundingClientRect();
      const isStuck = card.getBoundingClientRect().top < barTop - TOLERANCE_PX;

      bar.toggleAttribute("data-stuck", isStuck);

      for (const row of plot.querySelectorAll("[data-timeline-row]")) {
        row.toggleAttribute(
          "data-clipping",
          isStuck && row.getBoundingClientRect().top < barBottom - TOLERANCE_PX,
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
  }, [plotRef, barRef, cardRef, selectedSeriesId]);
}
