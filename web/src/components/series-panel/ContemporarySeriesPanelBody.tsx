/**
 * シリーズを選んでいる間の一覧パネルの中身として、同じ時代のシリーズの年表の区画を描く部品を置く。
 * 年表そのものは `ContemporarySeriesSection` が描き、`ContemporarySeriesPanelBody` は区画の名前とスクロールの枠だけを持つ。
 */

import type { ComponentProps } from "react";
import ContemporarySeriesSection from "@/components/contemporary-series/ContemporarySeriesSection";

/** 縦にスクロールする枠の中に年表を置き、区画の名前は画面に出さずに読み上げだけに使う。 */
export default function ContemporarySeriesPanelBody(
  props: ComponentProps<typeof ContemporarySeriesSection>,
) {
  // overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。
  return (
    <section
      aria-label="同じ時代のシリーズ"
      data-section="contemporary"
      className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar px-3"
    >
      <ContemporarySeriesSection {...props} />
    </section>
  );
}
