"use client";

/**
 * エピソード 1 回を、回の番号と括弧を外した題号の 1 行として描く部品を置く。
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
 * 回の番号を題の左に小さく出し、題号は括弧を外して 2 行で切らずに全文を出す。
 * ブラウザの `title` の吹き出しは出るまでの待ち時間をページから変えられないので、行には `title` 属性を付けず、括弧を残した全文の題号は読み上げ用の文にだけ置く。
 *
 * 配信基盤の URL を 1 つも持たない回は、ヘッドホンのアイコンを付けず、押すとリンクの代わりに、聴けるリンクが無いことを伝える文を出す。
 */
export default function EpisodeRow({
  episode,
  onBeforeOpenLinks,
}: EpisodeRowProps) {
  const popoverId = useId();
  const rowRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const { ripple, startRipple, clearRipple } = usePressRipple();
  const { episodeNumber, titleWithoutBrackets } = getEpisodeTitleParts(
    episode.title,
  );
  const hasLinks = PLATFORMS.some(
    (platform) => episode.links[platform] !== undefined,
  );

  const content = (
    <>
      <span
        aria-hidden="true"
        className="w-5 flex-none pt-0.5 text-right text-[0.75rem] text-ink-muted tabular-nums"
      >
        {episodeNumber}
      </span>
      <span aria-hidden="true" className="min-w-0 flex-1">
        {titleWithoutBrackets}
      </span>
      {hasLinks && (
        <HeadphonesIcon className="size-4 flex-none self-center text-ink-muted group-hover:text-point group-data-open:text-point" />
      )}
      <span className="sr-only">{episode.title}</span>
    </>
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
    }
  }

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        popoverTarget={popoverId}
        onClick={press}
        data-open={isOpen || undefined}
        className="group relative flex w-full cursor-pointer gap-2 overflow-hidden rounded-control border border-transparent py-2 pr-2 pl-1 text-left hover:bg-fill data-open:border-rule data-open:bg-fill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point"
      >
        {content}
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
      <ListenLinksPopover
        id={popoverId}
        anchorRef={rowRef}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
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
