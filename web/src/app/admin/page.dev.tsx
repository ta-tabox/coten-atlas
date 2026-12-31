/**
 * `catalog/` のシリーズと事物を手元で編集する管理画面のページを置く。
 * `next dev` でだけ配信され、`next build` の成果物には入らない（拡張子の扱いは `next.config.ts` が正）。
 *
 * 開くたびに `catalog/` を読み直すので、保存の後に再読み込みすれば保存したファイルの値が出る。
 */

import AnchorEditor from "@/components/admin/AnchorEditor";
import { loadCommittedLoci, loadLoci, loadSeries } from "@/lib/catalog-dir";
import { getPresentEnd } from "@/lib/era/scale";
import { resolvePresentEnds } from "@/lib/schema/series";

/** `catalog/` から読んだシリーズと事物の全件と、最後のコミットにある事物の全件を `AnchorEditor` へ渡し、管理画面を描く。 */
export default function AdminPage() {
  return (
    <AnchorEditor
      seriesList={resolvePresentEnds(loadSeries(), getPresentEnd(new Date()))}
      initialLoci={loadLoci()}
      committedLoci={loadCommittedLoci()}
    />
  );
}
