/**
 * シート（`BottomSheet`）の高さの動きが終わるのを、シートの中の部品が待つための関数を置く。
 * 動きの時間は持たず、`globals.css` の `--duration-sheet` が持つ。
 */

/**
 * `element` を囲むシートの高さが動いていれば、動き終わると解決する Promise を返し、動いていなければ null を返す。
 * Promise の値は、最後まで動けば true、途中でドラッグや段の変更に打ち切られれば false になる。
 *
 * 画面上の位置に合わせて開くものを、シートと一緒に動いている途中の位置で開かないために呼ぶ。
 */
export function waitForSheetMotion(element: Element): Promise<boolean> | null {
  const motions = element.closest("[data-bottom-sheet]")?.getAnimations() ?? [];

  if (motions.length === 0) {
    return null;
  }

  // 打ち切られた動きの `finished` は reject するので、結果を値で受ける。
  return Promise.allSettled(motions.map((motion) => motion.finished)).then(
    (results) => results.every(({ status }) => status === "fulfilled"),
  );
}
