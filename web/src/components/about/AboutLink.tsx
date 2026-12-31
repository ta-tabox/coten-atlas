/**
 * 行き先の種類とリンクを並べた一行を描く部品を置く。
 */

import type { ComponentType, ReactNode } from "react";
import NewTabLink from "@/components/link/NewTabLink";

type AboutLinkProps = {
  /** リンクの前に置く、行き先の種類（「番組公式」など）。 */
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
};

/**
 * `label` とリンクを一行に並べ、幅が足りなければリンクを次の行へ送る。
 */
export default function AboutLink({
  label,
  href,
  icon: Icon,
  children,
}: AboutLinkProps) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-3">
      <span className="text-sm text-ink-muted">{label}</span>
      <NewTabLink
        href={href}
        className="-mx-1 inline-block rounded-control px-1 text-link-body underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Icon className="mr-1.5 inline-block size-[1.05em] align-[-0.15em]" />
        {children}
        <span className="sr-only">（新しいタブで開く）</span>
      </NewTabLink>
    </p>
  );
}
