"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Check, ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { findNavItem, navGroups } from "@/components/layout/nav-config";
import { selectWorkspace, useCurrentWorkspace, WORKSPACES } from "@/components/layout/workspace-store";
import { cn } from "@/lib/utils";

function WorkspaceSelect({ collapsed }: { collapsed: boolean }) {
  const selected = useCurrentWorkspace();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          title={selected.name}
          aria-label={`当前空间：${selected.name}`}
          className={cn(
            "flex items-center rounded-[6px] border border-[#dfe2eb] bg-white/60 text-[#0f131f] transition-colors hover:border-[#c3c7d4]",
            collapsed ? "mx-auto size-9 justify-center" : "h-9 w-full gap-2 px-2 text-left text-[14px] leading-[22px]"
          )}
        >
          <span className="flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-[#9ca3b8] text-white">
            <Box className="size-3.5" />
          </span>
          {collapsed ? null : (
            <>
              <span className="min-w-0 flex-1 truncate">{selected.name}</span>
              <ChevronDown className="size-4 shrink-0 text-[#646c85]" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={collapsed ? "right" : "bottom"}
        align="start"
        className="w-[240px]"
      >
        {WORKSPACES.map((option) => (
          <DropdownMenuItem
            key={option.id}
            onSelect={() => selectWorkspace(option.id)}
            className="flex items-center justify-between gap-2 text-[13px]"
          >
            <span className="truncate">{option.name}</span>
            {selected.id === option.id ? <Check className="size-3.5 shrink-0 text-[#184ff2]" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppSidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const activeKey = findNavItem(pathname)?.item.key;
  const toggleLabel = collapsed ? "展开侧边栏" : "收起侧边栏";

  return (
    <div className="relative flex h-full flex-col">
      <div className={cn("shrink-0 pb-1", collapsed ? "px-2" : "px-3")}>
        <WorkspaceSelect collapsed={collapsed} />
      </div>

      <nav
        aria-label="应用开发平台"
        className={cn("min-h-0 flex-1 overflow-y-auto pb-6", collapsed ? "px-2" : "px-3")}
      >
        {navGroups.map((group) => (
          <div key={group.key}>
            {group.title && !collapsed ? (
              <div className="px-2 pt-2.5 pb-1 text-[12px] leading-[18px] text-[#646c85]">{group.title}</div>
            ) : null}
            {group.title && collapsed ? <div className="mx-2 my-2 border-t border-[#dfe2eb]" /> : null}
            {group.items.map((item) => {
              const active = item.key === activeKey;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center rounded-[6px] text-[14px] leading-[22px] text-[#0f131f] transition-colors",
                    collapsed ? "justify-center" : "gap-2 px-2",
                    active ? "bg-[#0f131f]/[0.06] font-semibold" : "text-[#292f42] hover:bg-[#0f131f]/[0.04]"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/icons/nav/${item.icon}.svg`} alt="" className="size-[18px] shrink-0" />
                  {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="shrink-0 px-3 py-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={toggleLabel}
          title={toggleLabel}
          className="flex size-9 items-center justify-center rounded-[6px] text-[#292f42] transition-colors hover:bg-[#0f131f]/[0.04]"
        >
          {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
        </button>
      </div>
    </div>
  );
}
