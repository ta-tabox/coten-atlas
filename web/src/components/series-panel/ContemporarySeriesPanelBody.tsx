/**
 * シリーズを選んでいる間の一覧パネルの中身として、同じ時代のシリーズの年表の区画を描く部品を置く。
 * 年表そのものは `ContemporarySeriesSection` が描き、`ContemporarySeriesPanelBody` は区画の名前とスクロールの枠だけを持つ。
 */

import ContemporarySeriesSection from "@/components/contemporary-series/ContemporarySeriesSection";
import type { SeriesHighlight } from "@/components/screen/layout-values";
import ScrollFrame from "@/components/scroll/ScrollFrame";
import type { ContemporaryTimelineValues } from "@/lib/series/contemporary-series";

type ContemporarySeriesPanelBodyProps = ContemporaryTimelineValues & {
  highlight: SeriesHighlight;
  onSelect: (seriesId: string) => void;
  /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
  onDeselect: () => boolean;
};

/**
 * 縦にスクロールする枠の中に年表を置き、選択が別のシリーズへ移ると先頭へ戻す。
 * 区画の名前は画面に出さずに読み上げだけに使う。
 */
export default function ContemporarySeriesPanelBody(
  props: ContemporarySeriesPanelBodyProps,
) {
  return (
    <section
      aria-label="同じ時代のシリーズ"
      data-section="contemporary"
      className="flex min-h-0 flex-col"
    >
      <ScrollFrame
        className="scroll-frame-inset"
        resetKey={props.selectedSeries.id}
        hasEdge={false}
      >
        {/* パネルの見出しは選択中のシリーズの題を出さないので、カードを留めて、何を選んでいるかを見せ続ける。 */}
        <ContemporarySeriesSection {...props} isSelectedCardSticky={true} />
      </ScrollFrame>
    </section>
  );
}
