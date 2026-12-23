/**
 * 番組の YouTube 公式チャンネルを別タブで開くリンクを描く部品を置く。
 *
 * YouTube の規定は、マークをリンクにしてよい行き先を YouTube のチャンネルに限るので、回ごとの動画でなくチャンネルを 1 つだけ開く。
 * 規定はチャンネルをマークとハンドル名の並びで示すよう求めるので、文字はハンドル名（`@cotenradio`）にする。
 */

import ArrowUpRightIcon from "@/components/icons/ArrowUpRightIcon";
import YouTubeIcon from "@/components/icons/YouTubeIcon";

const CHANNEL_URL = "https://www.youtube.com/@cotenradio";

/** 番組の YouTube 公式チャンネルを別タブで開くリンクを、マークとハンドル名の並びに、ホバーで右上へずれる矢印を添えて描く。 */
export default function YouTubeChannelLink() {
  return (
    <a
      href={CHANNEL_URL}
      // 地図の選択状態を残すため、YouTube は別タブで開く。
      // noopener は開いたページに window.opener を渡さず、noreferrer は YouTube へ Referer ヘッダを送らない。
      target="_blank"
      rel="noopener noreferrer"
      className="group flex rounded-control px-0.5 py-1 text-[0.75rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-point"
    >
      <span className="muted-link flex items-center gap-1">
        <YouTubeIcon className="size-3.5 flex-none" />
        <span className="truncate">@cotenradio</span>
        <ArrowUpRightIcon className="-ml-0.5 size-3 flex-none" />
      </span>
      <span className="sr-only">
        （YouTube の公式チャンネルを新しいタブで開く）
      </span>
    </a>
  );
}
