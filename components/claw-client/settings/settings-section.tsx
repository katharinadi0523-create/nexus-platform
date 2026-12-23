"use client";

import type { ReactNode } from "react";

/** 设置页里一个分类的标题、说明和右侧按钮。 */
export function SettingsSectionLayout({ title, description, extra, children }: { title: string; description?: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto w-full max-w-[880px] pb-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[20px] leading-[30px] font-semibold text-[#0f131f]">{title}</h2>
          {description ? <p className="mt-1 text-[14px] leading-[22px] text-[#646c85]">{description}</p> : null}
        </div>
        {extra ? <div className="flex shrink-0 gap-2">{extra}</div> : null}
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}
