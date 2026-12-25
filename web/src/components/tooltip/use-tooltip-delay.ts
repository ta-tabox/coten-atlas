/**
 * ツールチップを出すまでの待ち時間を計るフックを置く。
 * 何をホバーとみなすかと、ツールチップを描くかの状態は持たず、`Tooltip` と `useHoverTooltip` が持つ。
 *
 * ツールチップが消えてから `TOOLTIP_SKIP_WINDOW_MS` 以内は、別の要素へ移っても待たない。
 * 隣の要素と見比べる操作で、要素ごとに待たされないためである。
 * 前に消えた時刻は、別々に描かれる要素のあいだで比べるので、部品の state でなくモジュールの変数に置く。
 */

import { useEffect, useRef } from "react";

/**
 * 要素に載せてからツールチップを出すまで待つ時間（ミリ秒）。
 * 150 未満だと通り過ぎるだけのマウスでツールチップが開き、250 を超えると意図してホバーしたときの反応が鈍い。
 */
export const TOOLTIP_SHOW_DELAY_MS = 200;

/**
 * ツールチップが消えてから、待たずに次のツールチップを出せる時間（ミリ秒）。
 * 隣の要素へ移る操作には足りる長さで、別の操作のあとには待ちへ戻る長さである。
 */
export const TOOLTIP_SKIP_WINDOW_MS = 300;

/** ツールチップが最後に消えた時刻で、一度も消えていなければ null。 */
let hiddenAt: number | null = null;

/**
 * 最後に消えた時刻を忘れ、次のツールチップを待たせる。
 * テストが、前のテストで消えた時刻を引き継がないために呼ぶ。
 */
export function resetTooltipDelay(): void {
  hiddenAt = null;
}

/** 出すまでの待ちを始める関数（`start`）・取りやめる関数（`cancel`）・ツールチップが消えたことを知らせる関数（`markHidden`）を返す。 */
export function useTooltipDelay() {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // アンマウントの後に待ちが明けて `show` を呼ばない。
  useEffect(
    () => () => {
      if (timer.current !== null) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  function cancel(): void {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }

  /** 前の待ちを取りやめ、`TOOLTIP_SHOW_DELAY_MS` 待ってから、待たなくてよければすぐに、`show` を呼ぶ。 */
  function start(show: () => void): void {
    cancel();

    if (hiddenAt !== null && Date.now() - hiddenAt < TOOLTIP_SKIP_WINDOW_MS) {
      show();

      return;
    }

    timer.current = setTimeout(show, TOOLTIP_SHOW_DELAY_MS);
  }

  /** 出ていたツールチップを消したときに呼ぶ。 */
  function markHidden(): void {
    hiddenAt = Date.now();
  }

  return { start, cancel, markHidden };
}
