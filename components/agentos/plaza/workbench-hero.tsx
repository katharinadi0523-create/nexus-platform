"use client";

import Image from "next/image";
import { IconArrowRight, IconShareAlt } from "@arco-design/web-react/icon";
import { copyAgentLink } from "@/components/agentos/plaza/copy-agent-link";
import type { AgentPlazaItem } from "@/components/agentos/plaza/agent-plaza-items";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = ["对话派活", "项目推进", "群聊协作", "连接自己的电脑"];

const ACTION_CLASS =
  "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-5 text-[14px] leading-[22px] font-medium no-underline transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

/** 广场顶部的推荐横幅。 */
export function WorkbenchHero({ item }: { item: AgentPlazaItem }) {
  return (
    <section
      aria-label={`推荐：${item.name}`}
      className="relative isolate flex min-h-[320px] shrink-0 items-center overflow-hidden rounded-[16px] bg-[linear-gradient(100deg,#050a5e_0%,#07107a_45%,#0a1285_100%)] shadow-[0_16px_40px_-12px_rgba(12,20,130,0.55)]"
    >
      <Image
        src="/images/plaza/workbench-hero.webp"
        alt=""
        width={1536}
        height={660}
        priority
        sizes="768px"
        className="absolute top-0 right-0 -z-10 h-full w-auto max-w-none [mask-image:linear-gradient(90deg,transparent_0%,#000_34%)]"
      />
      <span
        aria-hidden
        className="absolute -top-32 -left-24 -z-10 size-[420px] rounded-full bg-[radial-gradient(circle,rgba(86,102,255,0.5)_0%,transparent_68%)]"
      />
      <span
        aria-hidden
        className="absolute -bottom-40 left-[28%] -z-10 size-[380px] rounded-full bg-[radial-gradient(circle,rgba(0,190,255,0.24)_0%,transparent_68%)]"
      />

      <div className="flex max-w-[520px] flex-col items-start px-10 py-9">
        {item.badge ? (
          <span className="rounded-full border border-white/25 bg-white/12 px-3 text-[12px] leading-[22px] font-medium text-[#c9d6ff]">
            {item.badge}
          </span>
        ) : null}
        <h2 className="mt-3 bg-[linear-gradient(92deg,#ffffff_0%,#d5e2ff_48%,#8fe3ff_100%)] bg-clip-text text-[40px] leading-[52px] font-semibold text-transparent">
          {item.name}
        </h2>
        <p className="mt-2 max-w-[428px] text-[16px] leading-[26px] text-[#d3dcff]">{item.description}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {HIGHLIGHTS.map((label) => (
            <li
              key={label}
              className="rounded-[6px] border border-white/15 bg-white/10 px-2.5 text-[12px] leading-6 text-[#e4eaff] backdrop-blur-sm"
            >
              {label}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex items-center gap-3">
          <a
            href={item.href}
            target="_blank"
            rel="noopener"
            className={cn(
              ACTION_CLASS,
              "group bg-white text-[#184ff2] shadow-[0_8px_24px_0_rgba(80,130,255,0.45)] hover:bg-[#eef3ff] hover:text-[#184ff2]"
            )}
          >
            进入工作台
            <IconArrowRight aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5" />
          </a>
          <button
            type="button"
            className={cn(ACTION_CLASS, "border border-white/30 bg-white/10 text-white hover:bg-white/20")}
            onClick={() => void copyAgentLink(item.href)}
          >
            <IconShareAlt aria-hidden />
            复制链接
          </button>
        </div>
      </div>
    </section>
  );
}
