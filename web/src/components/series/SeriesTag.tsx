/**
 * シリーズのタグ 1 つを、押せない文字として描く部品を置く。
 * 地も枠も付けない理由は、`.claude/rules/design.md`「プロジェクト固有」が持つ。
 */

type SeriesTagProps = {
  tag: string;
  /** 文字の大きさを親から引き継ぐか。 */
  isCompact?: boolean;
};

/** `tag` の頭に「#」を付けて描き、「#」は読み上げに含めない。 */
export default function SeriesTag({ tag, isCompact = false }: SeriesTagProps) {
  return (
    <span
      className={`whitespace-nowrap text-ink-muted ${isCompact ? "" : "text-[0.75rem]"}`}
    >
      <span aria-hidden="true">#</span>
      {tag}
    </span>
  );
}
