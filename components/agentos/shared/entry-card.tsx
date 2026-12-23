"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { IconArrowRight } from "@arco-design/web-react/icon";
import { cn } from "@/lib/utils";

export type EntryCardTone = "solid" | "soft" | "plain";

const TONE: Record<EntryCardTone, { card: string; icon: string; title: string; description: string; arrow?: string }> = {
  solid: {
    card: "border-transparent bg-[linear-gradient(100deg,#184ff2_0%,#3f5bf6_52%,#7759f7_100%)] shadow-[0_6px_16px_0_rgba(24,79,242,0.22)] hover:shadow-[0_10px_24px_0_rgba(24,79,242,0.32)]",
    icon: "bg-white/20 text-white",
    title: "text-white",
    description: "text-white/85",
    arrow: "text-white",
  },
  soft: {
    card: "border-[#b8c9ff] bg-[linear-gradient(100deg,#e6eeff_0%,#eeebff_100%)] hover:border-[rgb(var(--primary-6))] hover:shadow-[0_10px_24px_0_rgba(24,79,242,0.14)]",
    icon: "bg-[rgb(var(--primary-6))] text-white",
    title: "text-[rgb(var(--primary-6))]",
    description: "text-[color:var(--color-text-2)]",
    arrow: "text-[rgb(var(--primary-6))]",
  },
  plain: {
    card: "border-[color:var(--yb-border-2)] bg-white hover:border-[rgb(var(--primary-6))] hover:shadow-[0_4px_12px_0_#00000014]",
    icon: "bg-[rgb(var(--primary-1))] text-[rgb(var(--primary-6))]",
    title: "text-[color:var(--color-text-1)]",
    description: "text-[color:var(--color-text-3)]",
  },
};

/** 带图标和说明的大按钮，用在页面最主要的几个入口。传 href 是跳转，传 onClick 是当前页操作。 */
export function EntryCard({
  icon,
  title,
  description,
  tone = "plain",
  href,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  tone?: EntryCardTone;
  href?: string;
  onClick?: () => void;
}) {
  const style = TONE[tone];
  const className = cn(
    "group flex w-full min-w-0 cursor-pointer items-center gap-4 rounded-[8px] border p-4 text-left no-underline transition-[box-shadow,border-color] duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--primary-6))]",
    style.card
  );
  const content = (
    <>
      <span
        className={cn("flex size-10 shrink-0 items-center justify-center rounded-[8px] text-[20px] [&_svg]:size-5", style.icon)}
        aria-hidden
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[16px] leading-6 font-semibold", style.title)}>{title}</span>
        <span className={cn("block text-[14px] leading-[22px]", style.description)}>{description}</span>
      </span>
      {style.arrow ? (
        <IconArrowRight
          aria-hidden
          className={cn("shrink-0 text-[16px] transition-transform duration-150 group-hover:translate-x-1", style.arrow)}
        />
      ) : null}
    </>
  );

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className} onClick={onClick}>
      {content}
    </button>
  );
}
