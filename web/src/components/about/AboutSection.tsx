/**
 * `/about` の本文の一節を描く部品を置く。
 * 文章は持たず、`children` が渡す `<p>` と `AboutLink` を縦に並べる。
 */

import type { ReactNode } from "react";

/** 節の文字の大きさごとの、見出しと本文のクラス。 */
const SIZE_CLASSES = {
  medium: { title: "text-lg", body: "leading-[1.85]" },
  small: { title: "text-base", body: "text-sm leading-[1.8]" },
} as const;

type AboutSectionProps = {
  title: string;
  /** `small` は、本文より控えめに見せる節（ライセンス）に使う。 */
  size?: keyof typeof SIZE_CLASSES;
  children: ReactNode;
};

/** 見出し（`title`）の下に `children` を並べた節を描く。 */
export default function AboutSection({
  title,
  size = "medium",
  children,
}: AboutSectionProps) {
  const classes = SIZE_CLASSES[size];

  return (
    <section className="mt-11">
      <h2 className={`font-heading font-bold text-heading ${classes.title}`}>
        {title}
      </h2>
      <div className={`mt-3 space-y-2 [&_code]:text-[0.9em] ${classes.body}`}>
        {children}
      </div>
    </section>
  );
}
