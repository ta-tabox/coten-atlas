/**
 * 年表のカードのタグの行として、先頭のタグと、残りの数を描く部品を置く。
 * 残りのタグは、数にマウスを載せたときのツールチップで見せる。
 */

import { Fragment } from "react";
import SeriesTag from "@/components/series/SeriesTag";
import Tooltip from "@/components/tooltip/Tooltip";

/** 行に文字で出すタグの数の上限。 */
const SHOWN_TAG_COUNT = 2;

/**
 * `tags` の先頭から 2 個を出し、残りがあれば「+1」の形の数を続ける。
 * 読み上げでは、数の代わりに残りのタグを読む。
 */
export default function ContemporarySeriesTags({
  tags,
}: {
  tags: readonly string[];
}) {
  const hiddenTags = tags.slice(SHOWN_TAG_COUNT);

  return (
    <span data-series-tags className="flex h-4 items-center gap-1.5">
      {tags.slice(0, SHOWN_TAG_COUNT).map((tag, index) => (
        // タグの間の空白は、読み上げで前後のタグが一語につながらないために置く。
        <Fragment key={tag}>
          {index > 0 && " "}
          <SeriesTag tag={tag} inheritsTextSize={true} />
        </Fragment>
      ))}
      {hiddenTags.length > 0 && (
        <>
          <Tooltip text={hiddenTags.map((tag) => `#${tag}`).join(" ")}>
            <span
              aria-hidden="true"
              data-hidden-tag-count
              className="text-[0.625rem]"
            >
              +{hiddenTags.length}
            </span>
          </Tooltip>
          <span className="sr-only">{` ${hiddenTags.join(" ")}`}</span>
        </>
      )}
    </span>
  );
}
