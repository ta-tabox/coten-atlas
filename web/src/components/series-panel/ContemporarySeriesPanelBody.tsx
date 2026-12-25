/**
 * シリーズを選んでいる間の一覧パネルの中身として、同じ時代のシリーズの年表の区画を描く部品を置く。
 * 年表そのものは `ContemporarySeriesSection` が描き、`ContemporarySeriesPanelBody` は区画の名前とスクロールの枠だけを持つ。
 */

import type { ComponentProps } from "react";
import ContemporarySeriesSection from "@/components/contemporary-series/ContemporarySeriesSection";
import ScrollFrame from "@/components/shared/ScrollFrame";

/**
 * 縦にスクロールする枠の中に年表を置き、選択が別のシリーズへ移ると先頭へ戻す。
 * 区画の名前は画面に出さずに読み上げだけに使う。
 */
export default function ContemporarySeriesPanelBody(
  props: Omit<
    ComponentProps<typeof ContemporarySeriesSection>,
    "isSelectedCardSticky"
  >,
) {
  return (
    <section
      aria-label="同じ時代のシリーズ"
      data-section="contemporary"
      className="flex min-h-0 flex-col"
    >
      <ScrollFrame className="px-3" resetKey={props.selectedSeries.id}>
        {/* パネルの見出しは選択中のシリーズの題を出さないので、カードを留めて、何を選んでいるかを見せ続ける。 */}
        <ContemporarySeriesSection {...props} isSelectedCardSticky={true} />
      </ScrollFrame>
    </section>
  );
}
