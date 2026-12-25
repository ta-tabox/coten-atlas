"use client";

/**
 * エピソード 1 回を、回の番号と括弧を外した題号を持つ灰色の地のボタンとして描く部品を置く。
 * 配信基盤のリンクは行に置かず、行を押すと `ListenLinksPopover` が行の右下に重ねて出す。
 */

import { type MouseEvent, useId, useRef, useState } from "react";
import HeadphonesIcon from "@/components/icons/HeadphonesIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import ListenLinks from "@/components/series-detail/ListenLinks";
import ListenLinksPopover from "@/components/series-detail/ListenLinksPopover";
import { getEpisodeTitleParts } from "@/lib/format";
import type { Episode } from "@/lib/schema/episode";
import { PLATFORMS } from "@/lib/schema/link";

type EpisodeRowProps = {
  episode: Pick<Episode, "title" | "links">;
  /**
   * 押した行の `ListenLinksPopover` を開く前に呼ぶ。
   * 返した Promise が true で解決したら開き、false なら開かない。
   * `ListenLinksPopover` は行の画面上の位置に合わせて開くので、行を動かす呼び出し元は、動き終わるまで解決を遅らせる。
   * 渡さなければ、すぐに開く。
   */
  onBeforeOpenLinks?: () => Promise<boolean>;
};

/**
 * 回の番号を行の左上の角の札に出し、題号は括弧を外して 2 行で切らずに全文を出す。
 * ブラウザの `title` の吹き出しは出るまでの待ち時間をページから変えられないので、行には `title` 属性を付けず、括弧を残した全文の題号は読み上げ用の文にだけ置く。
 *
 * 「近い主題」のカード（`SeriesCard`）とは、タブの切り替えで題の左端がずれないよう左右の余白と枠の太さを揃え、見分けられるよう地と枠の色を変える。
 * 配信基盤の URL を 1 つも持たない回は、ヘッドホンのアイコンを付けず、押すとリンクの代わりに、聴けるリンクが無いことを伝える文を出す。
 */
export default function EpisodeRow({
  episode,
  onBeforeOpenLinks,
}: EpisodeRowProps) {
  const popoverId = useId();
  const rowRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isOpening, setIsOpening] = useState(false);
  const { ripple, startRipple, clearRipple } = usePressRipple();
  const { episodeNumber, titleWithoutBrackets } = getEpisodeTitleParts(
    episode.title,
  );
  const hasLinks = PLATFORMS.some(
    (platform) => episode.links[platform] !== undefined,
  );

  /**
   * 押した位置から波を出し、`ListenLinksPopover` を開閉する。
   * 開く前に待つものが無いときと、開いている `ListenLinksPopover` を閉じるときは、開閉をブラウザ（`popovertarget`）に任せる。
   */
  function press(event: MouseEvent<HTMLButtonElement>): void {
    startRipple(event);

    if (onBeforeOpenLinks === undefined || isOpen) {
      return;
    }

    event.preventDefault();
    setIsOpening(true);
    void openLinksAfter(onBeforeOpenLinks());
  }

  /** `canOpen` が true で解決したら、`ListenLinksPopover` を開く。 */
  async function openLinksAfter(canOpen: Promise<boolean>): Promise<void> {
    const shouldOpen = await canOpen;
    const source = rowRef.current;

    if (shouldOpen && source !== null) {
      // 待つ間にもう一度押されても、開いた `ListenLinksPopover` を閉じないよう、`force` を付ける。
      document
        .getElementById(popoverId)
        ?.togglePopover({ force: true, source });
      return;
    }

    setIsOpening(false);
  }

  /**
   * `ListenLinksPopover` の開閉（`nextIsOpen`）を反映し、開くのを待つ状態を終える。
   * 開いた知らせは `togglePopover` より遅れて届くので、待つ状態を先に終えると、その間だけ行の色が普段の色へ戻る。
   */
  function applyOpenChange(nextIsOpen: boolean): void {
    setIsOpen(nextIsOpen);
    setIsOpening(false);
  }

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        popoverTarget={popoverId}
        onClick={press}
        data-episode-row
        data-open={isOpen || isOpening || undefined}
        className={`relative block w-full cursor-pointer overflow-hidden rounded-control border border-transparent bg-fill pr-9 pb-2.5 pl-3.5 text-left transition-colors duration-150 motion-reduce:transition-none episode-active:border-point/45 episode-active:bg-point/6 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${episodeNumber === null ? "pt-2.5" : "pt-5"}`}
      >
        {episodeNumber !== null && (
          <span
            aria-hidden="true"
            data-episode-number
            className="absolute top-0 left-0 flex h-4.25 min-w-6 items-center justify-center rounded-br-md bg-ink/9 px-1.75 text-[0.625rem] leading-none font-semibold text-ink-muted tabular-nums transition-colors duration-150 motion-reduce:transition-none episode-active:bg-point/14 episode-active:text-point"
          >
            {episodeNumber}
          </span>
        )}
        <span aria-hidden="true" data-episode-title className="block">
          {titleWithoutBrackets}
        </span>
        {hasLinks && (
          <HeadphonesIcon className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted transition-colors duration-150 motion-reduce:transition-none episode-active:text-point" />
        )}
        <span className="sr-only">{episode.title}</span>
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
      <ListenLinksPopover
        id={popoverId}
        anchorRef={rowRef}
        isOpen={isOpen}
        onOpenChange={applyOpenChange}
      >
        {hasLinks ? (
          <ListenLinks episode={episode} />
        ) : (
          <p className="px-1.5 py-1 text-[0.8rem] text-ink-muted">
            この回を聴けるリンクはありません。
          </p>
        )}
      </ListenLinksPopover>
    </>
  );
}
