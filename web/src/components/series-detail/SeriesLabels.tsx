/**
 * 詳細カードの `region` と `tags` の札の行を描く部品を置く。
 * 札に地も枠も付けない理由は、`.claude/rules/design.md`「プロジェクト固有」が持つ。
 * 札を押したときの絞り込みは持たない。
 */

import SeriesTag from "@/components/series/SeriesTag";
import { REGION_NONE, type Series } from "@/lib/schema/series";

/**
 * `region` の札を先頭に、`tags` の札を `series.json` の順に並べる。
 * `region` が `地域なし` のときは `region` の札を出さない。
 */
export default function SeriesLabels({ series }: { series: Series }) {
  const regionLabel = series.region === REGION_NONE ? [] : [series.region];

  return (
    <ul
      aria-label="地域とタグ"
      className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[0.75rem]"
    >
      {regionLabel.map((region) => (
        <li key={region} data-label="region" className="font-bold text-ink">
          {region}
        </li>
      ))}
      {series.tags.map((tag) => (
        <li key={tag} data-label="tag">
          <SeriesTag tag={tag} />
        </li>
      ))}
    </ul>
  );
}
