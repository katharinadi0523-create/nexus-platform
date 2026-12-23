"use client";

import { useMemo } from "react";
import { IconFile, IconFolder } from "@arco-design/web-react/icon";
import { cn } from "@/lib/utils";
import type { MemoryItem } from "@/lib/mock/agentos/memory-stores";

interface Group {
  directory: string;
  items: MemoryItem[];
}

const directoryOf = (path: string) => path.slice(0, path.lastIndexOf("/"));
const fileName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

const byPath = (a: MemoryItem, b: MemoryItem) =>
  Number(b.path === "/INDEX.md") - Number(a.path === "/INDEX.md") || a.path.localeCompare(b.path, "zh-CN");

function groupByDirectory(memories: MemoryItem[]): Group[] {
  const groups = new Map<string, MemoryItem[]>();
  for (const memory of [...memories].sort(byPath)) {
    const directory = directoryOf(memory.path);
    groups.set(directory, [...(groups.get(directory) ?? []), memory]);
  }
  return [...groups]
    .map(([directory, items]) => ({ directory, items }))
    .sort((a, b) => a.directory.localeCompare(b.directory, "zh-CN"));
}

/** 按目录分组的记忆列表。 */
export function MemoryTree({
  memories,
  selectedId,
  onSelect,
}: {
  memories: MemoryItem[];
  selectedId?: string;
  onSelect: (memory: MemoryItem) => void;
}) {
  const groups = useMemo(() => groupByDirectory(memories), [memories]);

  return (
    <div className="flex flex-col gap-2">
      {groups.map(({ directory, items }) => (
        <section key={directory} aria-label={directory || "根目录"}>
          {directory ? (
            <h3
              title={directory}
              className="flex min-w-0 items-center gap-2 px-2 py-1 text-[14px] leading-[22px] text-[color:var(--color-text-3)]"
            >
              <IconFolder className="shrink-0" />
              <span className="min-w-0 truncate">{directory.slice(1)}</span>
            </h3>
          ) : null}
          <ul className={cn(directory && "pl-4")}>
            {items.map((memory) => {
              const selected = memory.id === selectedId;
              return (
                <li key={memory.id}>
                  <button
                    type="button"
                    title={memory.path}
                    aria-current={selected}
                    onClick={() => onSelect(memory)}
                    className={cn(
                      "flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-[4px] px-2 py-[5px] text-left text-[14px] leading-[22px] focus-visible:outline-2 focus-visible:outline-[color:rgb(var(--primary-6))]",
                      selected
                        ? "bg-[rgb(var(--primary-1))] text-[color:rgb(var(--primary-6))]"
                        : "text-[color:var(--color-text-1)] hover:bg-[color:var(--color-fill-2)]"
                    )}
                  >
                    <IconFile className="shrink-0" />
                    <span className="min-w-0 truncate">{fileName(memory.path)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
