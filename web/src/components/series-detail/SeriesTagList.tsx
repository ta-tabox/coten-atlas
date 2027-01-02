/**
 * 詳細のタグの行を描く部品を置く。
 * タグに地も枠も付けない理由は、`.claude/rules/design.md`「プロジェクト固有」が持つ。
 * タグを押したときの絞り込みは持たない。
 */

import SeriesTag from "@/components/series/SeriesTag";

/** `tags` を `series.json` の順に並べる。 */
export default function SeriesTagList({ tags }: { tags: readonly string[] }) {
  return (
    <ul
      aria-label="タグ"
      className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1 text-[0.8125rem]"
    >
      {tags.map((tag) => (
        <li key={tag}>
          <SeriesTag tag={tag} />
        </li>
      ))}
    </ul>
  );
}
