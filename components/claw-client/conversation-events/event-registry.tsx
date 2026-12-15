"use client";

import type { ComponentType, ReactNode } from "react";
import {
  Activity,
  AppWindow,
  Atom,
  BookOpen,
  BookText,
  Bookmark,
  Bot,
  Box,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleStop,
  Clock,
  Code2,
  Database,
  FilePen,
  FilePlus2,
  FileSearch,
  FileUp,
  Folder,
  Globe,
  History,
  ListChecks,
  Loader2,
  MessageSquareMore,
  Pickaxe,
  Plug,
  Puzzle,
  Search,
  Sparkle,
  Waypoints,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 覆盖 Figma `2301:49057` 会话事件全集：
 * thinking / knowledge / subagent / task_update / clarify / skill / memory / progress /
 * automation / search / read / mcp / openapi / term_bank / database / ontology_query /
 * ontology_action / workflow / list / env / run / edit / write / web / browser / deliver /
 * stop / third_party / other
 */
export type ConversationEventCategory =
  | "thinking"
  | "knowledge"
  | "subagent"
  | "task_update"
  | "clarify"
  | "skill"
  | "memory"
  | "progress"
  | "automation"
  | "search"
  | "read"
  | "mcp"
  | "openapi"
  | "term_bank"
  | "database"
  | "ontology_query"
  | "ontology_action"
  | "workflow"
  | "list"
  | "env"
  | "run"
  | "edit"
  | "write"
  | "web"
  | "browser"
  | "deliver"
  | "stop"
  | "history"
  | "third_party"
  | "other";

export type EventDetail =
  | { type: "command"; command: string; output: string; exitCode?: number }
  | { type: "file"; path: string; content: string }
  | { type: "search"; query: string; results: string[] }
  | { type: "raw"; input?: string; output: string };

export interface ProjectedEventData {
  key: string;
  name: string;
  runningName: string;
  ok: boolean;
  running: boolean;
  category: ConversationEventCategory;
  details: Array<{ tool: string; detail?: EventDetail }>;
  preview?: { file: string; content: string };
  meta?: {
    agentName?: string;
    sceneName?: string;
    targetName?: string;
    countLabel?: string;
    onOpenDetail?: () => void;
  };
}

export function SkillGlyphIcon({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-flex", className)} aria-hidden="true">
      <Pickaxe className="h-full w-full" />
      <Sparkle className="absolute -bottom-0.5 -left-0.5 h-[7px] w-[7px] fill-current" />
    </span>
  );
}

export interface EventMetaEntry {
  label: string;
  icon: LucideIcon | ComponentType<{ className?: string }>;
  unitFormatter: (count: number) => string;
  accent?: string;
}

export const EVENT_META: Record<ConversationEventCategory, EventMetaEntry> = {
  thinking: {
    label: "思考",
    icon: Atom,
    unitFormatter: (n) => `思考 ${n} 次`,
  },
  knowledge: {
    label: "知识库",
    icon: BookOpen,
    unitFormatter: (n) => `检索 ${n} 个知识库`,
  },
  subagent: {
    label: "智能体",
    icon: Bot,
    unitFormatter: (n) => `执行完成 ${n} 个子智能体`,
  },
  task_update: {
    label: "任务更新",
    icon: ListChecks,
    unitFormatter: (n) => `更新 ${n} 项任务`,
  },
  clarify: {
    label: "问答干预",
    icon: MessageSquareMore,
    unitFormatter: (n) => `确认 ${n} 次问题`,
  },
  skill: {
    label: "技能",
    icon: SkillGlyphIcon,
    unitFormatter: (n) => `使用 ${n} 个技能`,
  },
  memory: {
    label: "记忆",
    icon: Bookmark,
    unitFormatter: (n) => `记住 ${n} 条偏好`,
  },
  progress: {
    label: "查看进度",
    icon: Activity,
    unitFormatter: (n) => `查看进度 ${n} 次`,
  },
  automation: {
    label: "定时任务",
    icon: Clock,
    unitFormatter: (n) => `定时任务操作 ${n} 次`,
  },
  search: {
    label: "搜索",
    icon: Search,
    unitFormatter: (n) => `搜索 ${n} 次`,
  },
  read: {
    label: "读取文件",
    icon: FileSearch,
    unitFormatter: (n) => `读取 ${n} 个文件`,
  },
  mcp: {
    label: "MCP",
    icon: Waypoints,
    unitFormatter: (n) => `调用 ${n} 次 MCP`,
  },
  openapi: {
    label: "OpenAPI",
    icon: Plug,
    unitFormatter: (n) => `调用 ${n} 次接口`,
  },
  term_bank: {
    label: "术语库",
    icon: BookText,
    unitFormatter: (n) => `查询 ${n} 次术语库`,
  },
  database: {
    label: "数据库",
    icon: Database,
    unitFormatter: (n) => `查询 ${n} 次数据库`,
  },
  ontology_query: {
    label: "本体检索",
    icon: Box,
    unitFormatter: (n) => `本体检索 ${n} 次`,
  },
  ontology_action: {
    label: "本体行为",
    icon: Zap,
    unitFormatter: (n) => `执行 ${n} 个本体行为`,
  },
  workflow: {
    label: "工作流",
    icon: Waypoints,
    unitFormatter: (n) => `运行 ${n} 个工作流`,
  },
  list: {
    label: "查看文件夹",
    icon: Folder,
    unitFormatter: (n) => `查看 ${n} 个文件夹`,
  },
  env: {
    label: "运行环境",
    icon: Box,
    unitFormatter: () => "",
  },
  run: {
    label: "执行命令",
    icon: Code2,
    unitFormatter: (n) => `执行 ${n} 次命令`,
  },
  edit: {
    label: "文件修改",
    icon: FilePen,
    unitFormatter: (n) => `修改 ${n} 个文件`,
  },
  write: {
    label: "文件写入",
    icon: FilePlus2,
    unitFormatter: (n) => `写入 ${n} 个文件`,
  },
  web: {
    label: "网页浏览",
    icon: Globe,
    unitFormatter: (n) => `查看 ${n} 个网页`,
  },
  browser: {
    label: "浏览器操作",
    icon: AppWindow,
    unitFormatter: (n) => `网页操作 ${n} 次`,
  },
  deliver: {
    label: "交付",
    icon: FileUp,
    unitFormatter: (n) => `交付 ${n} 次`,
  },
  stop: {
    label: "停止",
    icon: CircleStop,
    unitFormatter: (n) => `停止 ${n} 个命令`,
  },
  history: {
    label: "历史回顾",
    icon: History,
    unitFormatter: (n) => `回顾之前的对话 ${n} 次`,
  },
  third_party: {
    label: "第三方工具",
    icon: Puzzle,
    unitFormatter: (n) => `调用 ${n} 个第三方工具`,
  },
  other: {
    label: "工具调用",
    icon: Wrench,
    unitFormatter: (n) => `使用 ${n} 个工具`,
  },
};

export function EventStatusIcon({
  ok,
  running,
  variant = "check",
  className,
}: {
  ok: boolean;
  running?: boolean;
  variant?: "check" | "circle";
  className?: string;
}) {
  if (running) {
    return <Loader2 className={cn("h-3.5 w-3.5 shrink-0 animate-spin text-[#646c85]", className)} />;
  }
  if (!ok) {
    return <X className={cn("h-3.5 w-3.5 shrink-0 text-[#e52e2d]", className)} />;
  }
  if (variant === "circle") {
    return <CheckCircle2 className={cn("h-3.5 w-3.5 shrink-0 text-[#646c85]", className)} />;
  }
  return <Check className={cn("h-3.5 w-3.5 shrink-0 text-[#646c85]", className)} />;
}

export function EventDetailView({ detail, tool }: { detail?: EventDetail; tool: string }) {
  if (!detail) {
    return <p className="text-[12px] text-[#9ca3b8]">没有输出</p>;
  }
  if (detail.type === "command") {
    const lines = (detail.output || "（没有输出）").split("\n");
    return (
      <div className="overflow-hidden rounded-[8px] border border-[#ebeef5] bg-[#f8f9fc] font-mono text-[12px] leading-5">
        <div className="border-b border-[#ebeef5] bg-[#f4f6fa] px-3 py-2 text-[#292f42]">
          <span className="select-none text-[#9ca3b8]">$ </span>
          <span className="whitespace-pre-wrap break-all">{detail.command}</span>
        </div>
        <div className="max-h-56 overflow-auto px-3 py-2">
          {lines.map((line, idx) => (
            <div key={idx} className="flex gap-3">
              <span className="w-5 shrink-0 select-none text-right text-[11px] text-[#9ca3b8] tabular-nums">
                {idx + 1}
              </span>
              <span className="min-w-0 whitespace-pre-wrap break-all text-[#4a5169]">{line || " "}</span>
            </div>
          ))}
        </div>
        {detail.exitCode !== undefined && detail.exitCode !== 0 ? (
          <div className="border-t border-[#ebeef5] px-3 py-1.5 text-[11px] text-[#e52e2d]">
            退出码 {detail.exitCode}
          </div>
        ) : null}
      </div>
    );
  }
  if (detail.type === "file") {
    return (
      <div className="overflow-hidden rounded-[8px] border border-[#ebeef5] bg-[#f8f9fc] text-[12px] leading-5">
        <div className="border-b border-[#ebeef5] bg-[#f4f6fa] px-3 py-1.5 font-mono text-[#646c85]">
          {detail.path}
        </div>
        <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all px-3 py-2 font-mono text-[#4a5169]">
          {detail.content}
        </pre>
      </div>
    );
  }
  if (detail.type === "search") {
    return (
      <div className="rounded-[8px] border border-[#ebeef5] bg-[#f8f9fc] px-3 py-2 text-[12px] leading-5 text-[#4a5169]">
        <p className="text-[#646c85]">搜索：{detail.query}</p>
        <ul className="mt-1 space-y-0.5">
          {detail.results.map((result) => (
            <li key={result} className="truncate">
              · {result}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-[8px] border border-[#ebeef5] bg-[#f8f9fc] text-[12px] leading-5">
      {detail.input ? (
        <pre className="whitespace-pre-wrap break-all border-b border-[#ebeef5] bg-[#f4f6fa] px-3 py-2 font-mono text-[#646c85]">
          {detail.input}
        </pre>
      ) : null}
      <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all px-3 py-2 font-mono text-[#4a5169]">
        {detail.output}
      </pre>
      <span className="sr-only">{tool}</span>
    </div>
  );
}

/**
 * 所有单条会话事件的可复用布局壳层（图标槽 + 垂直连接线 + 状态文案 + 折叠箭头 + 展开区）。
 */
export function EventTimelineItemShell({
  event,
  open,
  onToggle,
  titleNode,
  badgeNode,
  children,
  showConnector = false,
}: {
  event: ProjectedEventData;
  open: boolean;
  onToggle: () => void;
  titleNode?: ReactNode;
  badgeNode?: ReactNode;
  children?: ReactNode;
  showConnector?: boolean;
}) {
  const meta = EVENT_META[event.category] ?? EVENT_META.other;
  const Icon = meta.icon;
  const hasDetails = event.details.some((d) => Boolean(d.detail)) || Boolean(children);

  return (
    <div className="relative">
      {showConnector ? (
        <span
          aria-hidden="true"
          className="absolute bottom-[-6px] left-[9px] top-[22px] w-px bg-[#dfe2eb]"
        />
      ) : null}
      <div className="flex items-center gap-2 py-[4px]">
        <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center bg-white">
          {event.running ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#646c85]" />
          ) : (
            <Icon className="h-3.5 w-3.5 text-[#646c85]" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 items-center gap-1.5">
          {titleNode ?? (
            <button
              type="button"
              onClick={hasDetails ? onToggle : undefined}
              className={cn(
                "inline-flex min-w-0 items-center gap-1 text-left text-[13px] leading-5 transition-colors",
                hasDetails ? "cursor-pointer hover:text-[#0f131f]" : "cursor-default",
                event.running ? "text-[#292f42]" : "text-[#646c85]",
              )}
            >
              <span className="truncate">{event.running ? event.runningName : event.name}</span>
              {hasDetails ? (
                open ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
                )
              ) : null}
            </button>
          )}
          {badgeNode}
          {!event.running && !event.ok ? (
            <X className="h-3.5 w-3.5 shrink-0 text-[#e52e2d]" aria-label="失败" />
          ) : null}
        </div>
      </div>
      {open && hasDetails ? (
        <div className="mb-2 ml-7 mt-1 space-y-2">
          {children ??
            event.details.map((item, index) => (
              <EventDetailView key={`${event.key}-${index}`} detail={item.detail} tool={item.tool} />
            ))}
        </div>
      ) : null}
    </div>
  );
}
