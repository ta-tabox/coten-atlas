/**
 * デスクトップの幅の一覧パネルで、シリーズを選んでいる間に一覧の代わりに出す、同じ時代のシリーズの見出しと年表を描く部品を置く。
 * 年表そのものは `ContemporarySeriesSection` が描き、この部品は見出しとスクロールの枠だけを持つ。
 */

import { type ComponentProps, useId } from "react";
import ContemporarySeriesSection from "@/components/contemporary-series/ContemporarySeriesSection";

/** 選んだシリーズを除いた件数を添えた見出しの下に、縦にスクロールする年表を置く。 */
export default function ContemporarySeriesPanelBody(
  props: ComponentProps<typeof ContemporarySeriesSection>,
) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      data-section="contemporary"
      className="flex min-h-0 flex-col"
    >
      <h3
        id={headingId}
        className="shrink-0 px-4 pt-3 text-[0.9rem] font-bold text-heading"
      >
        同じ時代のシリーズ{" "}
        <span className="tabular-nums">{props.contemporarySeries.length}</span>
      </h3>
      {/* overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。 */}
      <div className="min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar px-3">
        <ContemporarySeriesSection {...props} />
      </div>
    </section>
  );
}
