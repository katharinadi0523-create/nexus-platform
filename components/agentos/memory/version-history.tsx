"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { memoryVersions, type MemoryStore } from "@/lib/mock/agentos/memory-stores";
import { OPERATION_LABEL } from "./memory-labels";
import { VersionDetail } from "./version-detail";

/** 单条记忆的版本：左边选版本，右边看这次改了什么。 */
export function VersionHistory({ store, memoryId }: { store: MemoryStore; memoryId: string }) {
  const versions = memoryVersions(store, memoryId);
  const [selectedId, setSelectedId] = useState("");
  const selected = versions.find((version) => version.id === selectedId) ?? versions[0];

  if (!selected) return null;

  return (
    <div className="flex min-h-0 flex-1">
      <ol className="w-[240px] shrink-0 overflow-y-auto border-r border-[color:var(--yb-border-2)] p-2" aria-label="版本">
        {versions.map((version, index) => (
          <li key={version.id}>
            <button
              type="button"
              aria-pressed={version.id === selected.id}
              onClick={() => setSelectedId(version.id)}
              className={cn(
                "w-full min-w-0 cursor-pointer rounded-[4px] px-3 py-2 text-left text-[14px] leading-[22px] focus-visible:outline-2 focus-visible:outline-[color:rgb(var(--primary-6))]",
                version.id === selected.id
                  ? "bg-[rgb(var(--primary-1))]"
                  : "hover:bg-[color:var(--color-fill-2)]"
              )}
            >
              <span className="block text-[color:var(--color-text-1)] tabular-nums">{version.createdAt}</span>
              <span className="block truncate text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
                {index === 0 ? "当前 · " : ""}
                {OPERATION_LABEL[version.operation]} · {version.actor.name}
                {version.redacted ? " · 已擦除" : ""}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="min-w-0 flex-1 overflow-y-auto p-6">
        <VersionDetail store={store} version={selected} />
      </div>
    </div>
  );
}
