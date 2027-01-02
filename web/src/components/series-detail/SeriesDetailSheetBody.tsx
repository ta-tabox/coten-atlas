"use client";

/**
 * スマホの幅のシートに置く、シリーズ 1 件の詳細の中身を描く部品を置く。
 * デスクトップの幅の詳細カードの中身は持たず、`SeriesDetailBody` が持つ。
 *
 * 題はスクロールの外に置き、年代と場所・タグ・タブの行・選んだタブの中身を一つのスクロールに並べる。
 * タブの行はスクロールの上端に留まるので、中身を読み進めても題とタブが残る。
 * シートの段は持たず、`stage` で受け取り、広げる操作を `onStageChange` で返す。
 */

import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useIsSheetShown } from "@/components/bottom-sheet/SheetSwap";
import ContemporarySeriesSection from "@/components/contemporary-series/ContemporarySeriesSection";
import { readReducedMotion } from "@/components/motion/reduced-motion";
import { waitForSheetMotion } from "@/components/motion/sheet-motion";
import type {
  SeriesDetailValues,
  SeriesHighlight,
} from "@/components/screen/layout-values";
import ScrollClipCover from "@/components/scroll/ScrollClipCover";
import StickyHeader from "@/components/scroll/StickyHeader";
import SeriesDeselectButton from "@/components/series/SeriesDeselectButton";
import EpisodeList from "@/components/series-detail/EpisodeList";
import RelatedSeriesList from "@/components/series-detail/RelatedSeriesList";
import SeriesDetailTabs, {
  type SeriesDetailTab,
  type SeriesDetailTabId,
} from "@/components/series-detail/SeriesDetailTabs";
import SeriesPeriodPlace from "@/components/series-detail/SeriesPeriodPlace";
import SeriesTagList from "@/components/series-detail/SeriesTagList";
import YouTubeChannelLink from "@/components/series-detail/YouTubeChannelLink";
import {
  isSheetContentOverflowing,
  useMeasureSheet,
} from "@/components/sheet-height/use-sheet-height";
import type { EraScale } from "@/lib/era/scale";
import { isTimedSeries } from "@/lib/schema/series";
import type { ContemporarySeriesValues } from "@/lib/series/contemporary-series";
import { SHEET_STAGE, type SheetStage } from "@/lib/sheet/sheet";

/** タブと、そのタブを選ぶと出す中身。 */
type DetailSection = SeriesDetailTab & {
  /** false なら、タブも中身も出さない。 */
  isShown: boolean;
  content: ReactNode;
};

type SeriesDetailSheetBodyProps = SeriesDetailValues &
  ContemporarySeriesValues &
  EraScale & {
    highlight: SeriesHighlight;
    stage: SheetStage;
    onStageChange: (stage: SheetStage) => void;
    onSelect: (seriesId: string) => void;
    /** 押下を受けたら true、前の押下を待っていて受けなければ false を返す。 */
    onDeselect: () => boolean;
  };

/**
 * `series` の題・年代と場所・タグと、エピソード・近い主題・同じ時代を切り替えるタブを描く。
 * タブを押すとシートを `expanded` の段へ広げ、中身が収まらなければ、題とタブの行だけが上に残る位置までスクロールする。
 * `expanded` の段を離れると、開いている配信のリンクを閉じ、年代と地名から見えるよう先頭へ戻す。
 */
export default function SeriesDetailSheetBody({
  series,
  placeName,
  episodes,
  relatedSeries,
  contemporarySeries,
  adjacentSeries,
  eras,
  presentEnd,
  highlight,
  stage,
  onStageChange,
  onSelect,
  onDeselect,
}: SeriesDetailSheetBodyProps) {
  const isSheetShown = useIsSheetShown();
  const measureSheet = useMeasureSheet();
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedId, setSelectedId] = useState<SeriesDetailTabId>("episodes");
  const [wasSheetShown, setWasSheetShown] = useState(isSheetShown);

  // シートは閉じた後も中身を描き続けるので、同じシリーズを開き直したときに、前に選んだタブを残さない。
  if (isSheetShown !== wasSheetShown) {
    setWasSheetShown(isSheetShown);

    if (isSheetShown) {
      setSelectedId("episodes");
    }
  }

  const sections: DetailSection[] = [
    {
      id: "episodes",
      label: "エピソード",
      count: null,
      isShown: true,
      content: (
        <>
          <div className="flex justify-end pt-1">
            <YouTubeChannelLink />
          </div>
          <EpisodeList state={episodes} onBeforeOpenLinks={expandSheet} />
        </>
      ),
    },
    {
      id: "related",
      label: "近い主題",
      count: relatedSeries.length,
      isShown: relatedSeries.length > 0,
      content: (
        <div className="pt-3">
          <RelatedSeriesList
            relatedSeries={relatedSeries}
            onSelect={onSelect}
          />
        </div>
      ),
    },
    {
      id: "contemporary",
      label: "同じ時代",
      count: contemporarySeries.length,
      isShown: isTimedSeries(series),
      content: isTimedSeries(series) && (
        <div className="pt-2">
          <ContemporarySeriesSection
            selectedSeries={series}
            contemporarySeries={contemporarySeries}
            adjacentSeries={adjacentSeries}
            eras={eras}
            presentEnd={presentEnd}
            highlight={highlight}
            onSelect={onSelect}
            // 題と × のボタンはシートの見出しに出続けるので、年表では、ボタンを置かず、カードも留めない。
            onDeselect={null}
            isSelectedCardSticky={false}
          />
        </div>
      ),
    },
  ];
  const shownSections = sections.filter((section) => section.isShown);
  const selected =
    shownSections.find((section) => section.id === selectedId) ??
    shownSections[0];

  // タブの選択はシートを描き直さずに変わるので、描くたびに、中身に合わせるシートの高さを測り直す。
  useLayoutEffect(measureSheet);

  useEffect(() => {
    if (stage !== SHEET_STAGE.expanded) {
      scrollHeaderTo(scrollRef.current, sectionRef.current, "shown");

      // 配信のリンクは画面に固定した位置に出るので、閉じないと、低くなったシートの外に残る。
      scrollRef.current
        ?.querySelector<HTMLElement>("[data-listen-popover]:popover-open")
        ?.hidePopover();
    }
  }, [stage]);

  /**
   * シートを `expanded` の段へ広げ、中身が収まらなければ題とタブの行だけが上に残る位置までスクロールし、どちらも終わると解決する Promise を返す。
   * Promise の値は、シートが最後まで広がれば true、途中で打ち切られれば false になる。
   *
   * 既に `expanded` の段なら、読んでいる位置を変えないよう、スクロールしない。
   */
  async function expandSheet(): Promise<boolean> {
    const scroll = scrollRef.current;
    const section = sectionRef.current;

    if (scroll === null || section === null) {
      return false;
    }

    // 段を変えた描画を終えないと、シートの高さの動きが始まらず、待つ相手を取れない。
    flushSync(() => onStageChange(SHEET_STAGE.expanded));

    if (stage === SHEET_STAGE.expanded) {
      return waitForSheetMotion(scroll);
    }

    scrollHeaderForReading(scroll, section);

    const isExpanded = await waitForSheetMotion(scroll);

    if (isExpanded) {
      await waitForScrollStop(scroll);
    }

    return isExpanded;
  }

  /** 押したタブ（`id`）の中身を先頭から見せ、シートを `expanded` の段へ広げる。 */
  function pressTab(id: SeriesDetailTabId): void {
    flushSync(() => {
      setSelectedId(id);
      onStageChange(SHEET_STAGE.expanded);
    });
    scrollHeaderForReading(scrollRef.current, sectionRef.current);
  }

  /**
   * スクロールがタグの途中で止まったら、先頭か区画の上端のうち近い方へ動かし、題の下に切れたタグを残さない。
   * CSS の scroll snap は、一覧の末尾を行き過ぎて跳ね返るブラウザで、区画の上端まで戻してしまうので使わない。
   */
  function settleHeader(): void {
    const scroll = scrollRef.current;
    const section = sectionRef.current;

    if (scroll === null || section === null) {
      return;
    }

    const { scrollTop } = scroll;
    const { offsetTop } = section;

    // スクロールの位置は端数を持ち、動かした先に 1px 届かないことがあるので、その差では動かし直さない。
    if (scrollTop >= 1 && scrollTop <= offsetTop - 1) {
      scrollHeaderTo(
        scroll,
        section,
        scrollTop < offsetTop / 2 ? "shown" : "hidden",
      );
    }
  }

  return (
    <>
      <div className="flex items-start gap-3 px-frame-inset">
        <h2 className="grow pt-1 font-heading text-[1.2rem] font-bold text-heading">
          {series.title}
        </h2>
        <SeriesDeselectButton onDeselect={onDeselect} />
      </div>

      <ScrollClipCover />
      {/* overflow-y-auto だけを指定すると CSS が横の overflow も auto に変えて横スクロールバーが出るので、overflow-x-hidden を明示する。 */}
      <div
        ref={scrollRef}
        data-sheet-scroll
        onScrollEnd={settleHeader}
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain stable-scrollbar scroll-frame-inset"
      >
        {/* 年代も場所も無いシリーズでは高さが 0 になり、`peek` の段は題の下端までになる。 */}
        <div data-sheet-peek-end>
          {/* 年代の注釈は画面の最前面に出るので、シートが閉じるときも作り直し、開いた注釈を画面に残さない。 */}
          <SeriesPeriodPlace
            key={`${series.id}-${isSheetShown}`}
            series={series}
            placeName={placeName}
          />
        </div>
        {/* スクロールの位置は整数へ丸められて区画の上端に 1px 届かないことがあるので、下に余白を置き、隠したタグの下端を見せない。 */}
        <div className="pb-1">
          <SeriesTagList tags={series.tags} />
        </div>

        {/* シートにわずかに収まらない中身でも、題とタブの行だけが残る位置までスクロールできるよう、スクロールの枠の高さを下限にする。
            収まる中身に下限を置くと、年代とタグの高さの分だけ余計にスクロールできてしまう。
            `--sticky-top` はタブの行の高さで、中身の要素を上端に留めるときに、タブの行の下へ置く位置になる。 */}
        <section
          ref={sectionRef}
          aria-label={selected.label}
          className="[--sticky-top:2.75rem] in-data-sheet-content-overflow:min-h-full"
        >
          {/* 同じ時代の年表は、自分の見出しをタブの行の下に留め、隠れる行を薄くするので、ぼかしを重ねない。 */}
          <StickyHeader hasEdge={selected.id !== "contemporary"}>
            <SeriesDetailTabs
              tabs={shownSections}
              selectedId={selected.id}
              onPress={pressTab}
            />
          </StickyHeader>
          {selected.content}
          <div data-sheet-content-end />
        </section>
      </div>
    </>
  );
}

/**
 * `expanded` の段で中身を読む位置へ、スクロールの枠（`scroll`）を動かす。
 * 中身がシートに収まらなければ、読む場所を広げるよう年代と場所とタグを隠し、収まれば、すべてが見える先頭へ動かす。
 */
function scrollHeaderForReading(
  scroll: HTMLElement | null,
  section: HTMLElement | null,
): void {
  if (scroll !== null) {
    scrollHeaderTo(
      scroll,
      section,
      isSheetContentOverflowing(scroll) ? "hidden" : "shown",
    );
  }
}

/**
 * スクロールの枠（`scroll`）を、年代と場所とタグが見える先頭（`shown`）か、区画（`section`）が上端に来てそれらが隠れる位置（`hidden`）へ動かす。
 * 区画の途中まで読み進めていれば、まず動きなしで区画の先頭へ戻し、長い一覧を通り過ぎる動きを見せない。
 * 動きを減らす設定の端末では、すべて動きなしで移す。
 */
function scrollHeaderTo(
  scroll: HTMLElement | null,
  section: HTMLElement | null,
  header: "shown" | "hidden",
): void {
  if (scroll === null || section === null) {
    return;
  }

  scroll.scrollTop = Math.min(scroll.scrollTop, section.offsetTop);
  scroll.scrollTo({
    top: header === "hidden" ? section.offsetTop : 0,
    behavior: readReducedMotion() ? "auto" : "smooth",
  });
}

/**
 * スクロールが止まったと見なすまでに、位置が変わらずに続くフレームの数。
 * 動きの終わり際には、位置の変わらないフレームが挟まることがある。
 */
const STILL_FRAME_COUNT = 3;

/**
 * `scroll` のスクロールの位置が変わらなくなると解決する Promise を返す。
 * `scrollend` を持たないブラウザでも止まったことが分かるよう、位置をフレームごとに読む。
 */
function waitForScrollStop(scroll: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    let previousTop = scroll.scrollTop;
    let stillFrames = 0;

    function check(): void {
      stillFrames = scroll.scrollTop === previousTop ? stillFrames + 1 : 0;
      previousTop = scroll.scrollTop;

      if (stillFrames >= STILL_FRAME_COUNT) {
        resolve();
        return;
      }

      requestAnimationFrame(check);
    }

    requestAnimationFrame(check);
  });
}
