/**
 * シリーズのタグ 1 つを、押せない文字として描く部品を置く。
 * 地も枠も付けない理由は、`.claude/rules/design.md`「プロジェクト固有」が持つ。
 */

/** `tag` の頭に「#」を付けて描き、「#」は読み上げに含めない。 */
export default function SeriesTag({ tag }: { tag: string }) {
  return (
    <span className="text-[0.75rem] whitespace-nowrap text-ink-muted">
      <span aria-hidden="true">#</span>
      {tag}
    </span>
  );
}
