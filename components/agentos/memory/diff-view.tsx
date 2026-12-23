"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { diffLines, type DiffLine } from "./diff-lines";

const LINE_STYLE: Record<DiffLine["type"], { mark: string; label: string; className: string }> = {
  same: { mark: "", label: "", className: "text-[color:var(--color-text-2)]" },
  added: { mark: "+", label: "新增：", className: "bg-[rgb(var(--success-1))] text-[color:var(--color-text-1)]" },
  removed: { mark: "−", label: "删除：", className: "bg-[rgb(var(--danger-1))] text-[color:var(--color-text-1)]" },
};

/** 内容前后对比，绿色是新增，红色是删除。 */
export function DiffView({ before, after }: { before: string | null; after: string | null }) {
  const lines = useMemo(() => diffLines(before, after), [before, after]);

  return (
    <div className="overflow-hidden rounded-[4px] border border-[color:var(--yb-border-2)] py-2 text-[14px] leading-6">
      {lines.map((line, index) => {
        const style = LINE_STYLE[line.type];
        return (
          <div key={index} className={cn("flex min-w-0 px-3", style.className)}>
            <span className="w-5 shrink-0 select-none" aria-hidden>
              {style.mark}
            </span>
            {style.label ? <span className="sr-only">{style.label}</span> : null}
            <span className="min-w-0 flex-1 break-words whitespace-pre-wrap">{line.text || " "}</span>
          </div>
        );
      })}
    </div>
  );
}
