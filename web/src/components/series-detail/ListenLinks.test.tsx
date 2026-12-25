/**
 * 配信基盤のリンクの並びの部品（`ListenLinks`）の単体テストを置く。
 * ブラウザのツールチップを出す `title` 属性を持たないことを検証する。
 *
 * どの基盤のリンクを出すかと開く URL は `SeriesDetailCard.test.tsx` が検証するので、ここには書かない。
 */

import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import ListenLinks from "@/components/series-detail/ListenLinks";

it("配信基盤のリンクを、title 属性を付けずに出す", () => {
  const { container } = render(
    <ListenLinks
      episode={{
        links: {
          spotify: "https://open.spotify.com/episode/a",
          "apple-podcasts": "https://podcasts.apple.com/jp/podcast/a",
        },
      }}
    />,
  );

  expect(screen.getAllByRole("link")).toHaveLength(2);
  expect(container.querySelector("[title]")).toBeNull();
});
