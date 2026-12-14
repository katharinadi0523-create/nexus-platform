"use client";

import Link from "next/link";
import {
  Activity, AppWindow, BookA, Bot, Boxes, ChevronDown,
  Database, Gauge, KeyRound, Network,
  Plug, Puzzle, Settings2, Sparkles, Tags, Workflow,
} from "lucide-react";
import { EXTERNAL_SERVICE_WORKSPACES, useExternalServicesDemo } from "@/lib/external-services-demo";
import { cn } from "@/lib/utils";
import { GlobalHeader } from "@/components/layout/global-header";

const groups = [
  { title: "AI资产库", items: [
    { label: "应用广场", href: "/ai-assets/app-marketplace", icon: AppWindow },
    { label: "组件广场", href: "/tool-marketplace", icon: Settings2 },
    { label: "技能广场", href: "/skills-hub", icon: Boxes },
  ] },
  { title: "应用管理", items: [
    { label: "Claw", href: "/claw-hub-next", icon: Plug },
    { label: "智能体", href: "/agent", icon: Bot },
    { label: "多智能体", href: "/multi-agent", icon: Network },
    { label: "智能体观测", href: "/service-monitoring", icon: Gauge },
  ] },
  { title: "资源管理", items: [
    { label: "技能管理", href: "/skills-management", icon: Sparkles },
    { label: "MCP管理", href: "/mcp-management", icon: Puzzle },
    { label: "插件管理", href: "/openapi-management", icon: Plug },
    { label: "工作流", href: "/workflow", icon: Workflow },
    { label: "知识库", href: "/knowledge-base", icon: Boxes },
    { label: "数据库", href: "/database", icon: Database },
    { label: "术语库", href: "/term-bank", icon: BookA },
  ] },
  { title: "业务管理", items: [
    { label: "标签管理", href: "/tag-management", icon: Tags },
    { label: "API Key管理", href: "/api-key", icon: KeyRound },
    { label: "服务监控", href: "/service-monitoring", icon: Activity },
  ] },
];

export function AFComponentPlazaShell({ children }: { children: React.ReactNode }) {
  const { activeWorkspaceId, setActiveWorkspaceId } = useExternalServicesDemo();

  return <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-900">
    <GlobalHeader />
      <div className="flex min-h-0 flex-1 pt-[60px]">
        <aside className="hidden w-[218px] shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
          <div className="px-3 pb-3 pt-2">
            <label className="relative block">
              <span className="sr-only">当前工作空间</span>
              <select value={activeWorkspaceId} onChange={(event) => setActiveWorkspaceId(event.target.value)} className="h-8 w-full appearance-none rounded border border-[#bac4d5] bg-transparent pl-3 pr-8 text-[13px] text-[#313b4f] outline-none focus:border-blue-500">
                {EXTERNAL_SERVICE_WORKSPACES.map((workspace) => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-2 size-4 text-[#626e81]" />
            </label>
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" aria-label="管控端侧边导航">
            {groups.map((group) => <div key={group.title} className="mb-5">
              <div className="mb-1 px-2 text-[12px] text-[#71809a]">{group.title}</div>
              <div className="space-y-0.5">{group.items.map((item) => {
                const Icon = item.icon;
                const active = item.label === "组件广场";
                return <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex h-9 items-center gap-2 rounded px-2 text-[13px] hover:bg-white", active ? "bg-white font-semibold text-[#2765e8] shadow-[0_0_0_1px_#e5e9f2]" : "text-[#354057]") }>
                  <Icon className={cn("size-[18px] shrink-0", active ? "text-[#2773ff]" : "text-[#313b4f]")} />{item.label}
                </Link>;
              })}</div>
            </div>)}
          </nav>
        </aside>
        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-50">{children}</main>
      </div>
  </div>;
}
