"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 输入框里能用 @ 点名的对象。 */
export interface MentionItem {
  id: string;
  label: string;
  section: string;
  note?: string;
  icon?: ReactNode;
  badge?: ReactNode;
}

/** 光标前是否正在输入 @xxx。名字里可以有空格和“·”，所以按已知名字判断。 */
export function detectMention(text: string, caret: number, items: MentionItem[]) {
  const before = text.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start < 0) return null;
  const query = before.slice(start + 1);
  if (query.includes("\n") || items.some((item) => query.startsWith(`${item.label} `))) return null;
  return filterMentions(items, query).length || !/\s/.test(query) ? { start, query } : null;
}

export function filterMentions(items: MentionItem[], query: string) {
  const q = query.trim().toLowerCase();
  return q ? items.filter((item) => item.label.toLowerCase().includes(q)) : items;
}

export function MentionMenu({
  items,
  activeIndex,
  onActiveIndexChange,
  onPick,
}: {
  items: MentionItem[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onPick: (item: MentionItem) => void;
}) {
  return (
    <div role="listbox" aria-label="选择智能体" className="max-h-[300px] w-[320px] overflow-y-auto rounded-[12px] border border-[#ebeef5] bg-white p-2 shadow-[0_10px_30px_rgba(15,19,31,0.10)]">
      {items.map((item, index) => (
        <div key={item.id}>
          {item.section !== items[index - 1]?.section ? <div className="px-3 pt-1.5 pb-1 text-[12px] text-[#646c85]">{item.section}</div> : null}
          <button
            type="button"
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(event) => event.preventDefault()}
            onMouseEnter={() => onActiveIndexChange(index)}
            onClick={() => onPick(item)}
            className={cn("flex h-10 w-full items-center gap-2 rounded-[8px] px-3 text-left text-[14px] text-[#292f42]", index === activeIndex && "bg-[#f5f7fc]")}
          >
            {item.icon}
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.note ? <span className="max-w-[120px] shrink-0 truncate text-[12px] text-[#646c85]">{item.note}</span> : null}
            {item.badge}
          </button>
        </div>
      ))}
      {!items.length ? <p className="px-3 py-4 text-center text-[13px] text-[#646c85]">没有匹配的智能体</p> : null}
    </div>
  );
}
