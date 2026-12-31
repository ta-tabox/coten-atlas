/**
 * `/about` の本文の一節を描く部品を置く。
 * 文章は持たず、`children` が渡す `<p>` と `AboutLink` を縦に並べる。
 */

import type { ReactNode } from "react";

type AboutSectionProps = {
  title: string;
  children: ReactNode;
};

/** 前の節との境の線を上に引き、見出し（`title`）の下に `children` を並べた節を描く。 */
export default function AboutSection({ title, children }: AboutSectionProps) {
  return (
    <section className="mt-10 border-t border-rule pt-9">
      <h2 className="font-heading text-xl font-bold text-heading">{title}</h2>
      <div className="mt-4 space-y-3.5 [&_code]:rounded-sm [&_code]:bg-fill [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.875em]">
        {children}
      </div>
    </section>
  );
}
