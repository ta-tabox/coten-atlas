/**
 * 番組の YouTube 公式チャンネルを別タブで開くリンクを描く部品を置く。
 *
 * YouTube の規定は、マークをリンクにしてよい行き先を YouTube のチャンネルに限るので、回ごとの動画でなくチャンネルを 1 つだけ開く。
 * 規定はチャンネルをマークとハンドル名の並びで示すよう求めるので、文字はハンドル名（`@cotenradio`）にする。
 */

import YouTubeIcon from "@/components/icons/YouTubeIcon";
import ExternalTextLink from "@/components/shared/ExternalTextLink";

const CHANNEL_URL = "https://www.youtube.com/@cotenradio";

/** 番組の YouTube 公式チャンネルを別タブで開くリンクを、マークとハンドル名の並びで描く。 */
export default function YouTubeChannelLink() {
  // 地図の選択状態を残すため、YouTube は別タブで開く。
  return (
    <ExternalTextLink
      href={CHANNEL_URL}
      note="YouTube の公式チャンネルを新しいタブで開く"
      className="px-0.5 py-1 text-[0.75rem]"
    >
      <YouTubeIcon className="size-3.5 flex-none" />
      <span>@cotenradio</span>
    </ExternalTextLink>
  );
}
