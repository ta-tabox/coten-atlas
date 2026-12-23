/**
 * シート（`BottomSheet`）の高さの動きが終わるのを、シートの中の部品が待つための関数を置く。
 * 動きの時間は持たず、`globals.css` の `--duration-sheet` が持つ。
 */

/**
 * `element` を囲むシートの高さの動きが終わると解決する Promise を返し、動いていなければすぐに解決する。
 * Promise の値は、途中でドラッグや段の変更に打ち切られれば false、それ以外は true になる。
 *
 * 画面上の位置に合わせて開くものを、シートと一緒に動いている途中の位置で開かないために呼ぶ。
 */
export async function waitForSheetMotion(element: Element): Promise<boolean> {
  const motions = element.closest("[data-bottom-sheet]")?.getAnimations() ?? [];

  // 打ち切られた動きの `finished` は reject するので、結果を値で受ける。
  const results = await Promise.allSettled(
    motions.map((motion) => motion.finished),
  );

  return results.every(({ status }) => status === "fulfilled");
}
