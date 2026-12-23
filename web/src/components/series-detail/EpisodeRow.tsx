"use client";

/**
 * エピソード 1 回を、回の番号と括弧を外した題号の 1 行として描く部品を置く。
 * 配信基盤のリンクは行に置かず、行を押すと `ListenLinksPopover` が行の右下に重ねて出す。
 */

import { type MouseEvent, useId, useRef, useState } from "react";
import LinkIcon from "@/components/icons/LinkIcon";
import PressRipple from "@/components/press-ripple/PressRipple";
import { usePressRipple } from "@/components/press-ripple/use-press-ripple";
import ListenLinksPopover from "@/components/series-detail/ListenLinksPopover";
import { getEpisodeTitleParts } from "@/lib/format";
import type { Episode } from "@/lib/schema/episode";
import { PLATFORMS } from "@/lib/schema/link";

type EpisodeRowProps = {
  episode: Pick<Episode, "title" | "links">;
  /**
   * 行を押したときに呼び、待つものがあれば、終わると解決する Promise を返す。
   * 値が true なら配信基盤のリンクを開き、false なら開かない。
   * 待つものが無く、押してすぐ開くなら null を返す。
   * 行の位置が動かない置き場では、関数の代わりに null を渡す。
   */
  waitBeforeOpen: (() => Promise<boolean> | null) | null;
};

/**
 * 回の番号を題の左に小さく出し、題号は括弧を外して 2 行で切らずに全文を出す。
 * 括弧を残した全文の題号は、`title` 属性と読み上げ用の文に置く。
 *
 * 配信基盤の URL を 1 つも持たない回は、押しても開くものが無いので、鎖のアイコンを付けず押せない行にする。
 */
export default function EpisodeRow({
  episode,
  waitBeforeOpen,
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
      <span aria-hidden="true" className="min-w-0">
        {titleWithoutBrackets}
        {hasLinks && (
          <LinkIcon className="ml-1 inline size-3.5 align-[-0.125em]" />
        )}
      </span>
      <span className="sr-only">{episode.title}</span>
    </>
  );

  /**
   * 押した位置から波を出し、`waitBeforeOpen` が待つものを返せば、終わってから配信基盤のリンクを開く。
   * 待つものが無ければ、開閉をブラウザ（`popovertarget`）に任せる。
   */
  async function press(event: MouseEvent<HTMLButtonElement>): Promise<void> {
    startRipple(event);

    const waiting = waitBeforeOpen?.() ?? null;

    if (waiting === null) {
      return;
    }

    event.preventDefault();

    const canOpen = await waiting;
    const source = rowRef.current;

    if (canOpen && source !== null) {
      document
        .getElementById(popoverId)
        ?.togglePopover({ force: true, source });
    }
  }

  if (!hasLinks) {
    return (
      <div title={episode.title} className="flex gap-2 py-2 pr-2 pl-1">
        {content}
      </div>
    );
  }

  return (
    <>
      <button
        ref={rowRef}
        type="button"
        popoverTarget={popoverId}
        onClick={press}
        title={episode.title}
        className={`relative flex w-full cursor-pointer gap-2 overflow-hidden rounded-control py-2 pr-2 pl-1 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-point ${isOpen ? "bg-rule/60" : "hover:bg-rule/30"}`}
      >
        {content}
        <PressRipple origin={ripple} onEnd={clearRipple} />
      </button>
      <ListenLinksPopover
        id={popoverId}
        episode={episode}
        anchorRef={rowRef}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      />
    </>
  );
}
