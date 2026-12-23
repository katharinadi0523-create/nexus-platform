"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Clock,
  FolderKanban,
  LayoutGrid,
  Loader2,
  LogOut,
  MessageSquarePlus,
  MoreHorizontal,
  PanelLeft,
  Pin,
  Plus,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { ChatWorkspace } from "@/components/my-claw/chat/chat-workspace";
import { MyClawCapabilitiesPage } from "@/components/claw-client/capabilities-page";
import { MyClawAutomationWorkbench } from "@/components/my-claw/automation/automation-workbench";
import { ClawClientSettingsPage, parseSettingsSection, type SettingsSection } from "@/components/claw-client/settings-page";
import { ProjectCreatePage } from "@/components/claw-client/projects/project-create-page";
import { ProjectPage } from "@/components/claw-client/projects/project-page";
import { useProjectProgress, useProjects } from "@/components/claw-client/projects/project-store";
import { projectSignal } from "@/components/claw-client/projects/project-types";
import { WorkChatPage } from "@/components/claw-client/work/work-chat-page";
import { useWork, useWorkProgress } from "@/components/claw-client/work/work-store";
import { pendingApprovals, threadRuns } from "@/components/claw-client/work/work-types";
import { OPEN_PERSONAL_MODEL_SETTINGS_EVENT } from "@/components/claw-client/personal-model-demo-store";
import type { PersonalModelType } from "@/components/claw-client/personal-model-demo-store";
import { ClawClientWorkspacePage } from "@/components/claw-client/workspace-page";
import { useMyClaw } from "@/components/my-claw/provider";
import { ClawClientKnowledgePage } from "@/components/claw-client/knowledge-page";
import { ClarifyStatusCapsule } from "@/components/claw-client/clarify/clarify-status-capsule";
import { GroupChatProvider, useGroupChats } from "@/components/claw-client/group-chat/group-chat-store";
import { GroupCreatePage } from "@/components/claw-client/group-chat/group-create-page";
import { GroupChatPage } from "@/components/claw-client/group-chat/group-chat-page";
import { CURRENT_USER_ID } from "@/components/claw-client/group-chat/group-chat-data";
import { pendingGroupApprovals } from "@/components/claw-client/group-chat/group-approval";
import { GroupAvatar } from "@/components/claw-client/group-chat/group-chat-ui";
import { useClarifyRuntime } from "@/components/claw-client/clarify/clarify-runtime";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MY_CLAW_BRAND_ICON_SRC,
  MY_CLAW_PRODUCT_NAME,
  MY_CLAW_USER_DISPLAY_NAME,
} from "@/lib/mock/my-claw/branding";
import { cn } from "@/lib/utils";

type ClientTab =
  | "chat"
  | "workspace"
  | "capabilities"
  | "agents"
  | "skills"
  | "plugins"
  | "knowledge"
  | "automation"
  | "files"
  | "group"
  | "group-new"
  | "project"
  | "project-new";

const MAIN_NAV: Array<{
  key: ClientTab;
  label: string;
  icon: typeof MessageSquarePlus;
}> = [
  { key: "chat", label: "新对话", icon: MessageSquarePlus },
  { key: "workspace", label: "资料库", icon: BookOpen },
  { key: "capabilities", label: "能力", icon: LayoutGrid },
  { key: "automation", label: "自动化", icon: Clock },
];

function normalizeTab(tab: string | null): ClientTab {
  if (tab === "agents" || tab === "skills" || tab === "plugins" || tab === "ontology") {
    return "capabilities";
  }
  if (tab === "files" || tab === "library") return "workspace";
  if (tab === "knowledge") return "knowledge";
  if (tab === "group" || tab === "group-new" || tab === "project" || tab === "project-new") return tab;
  return MAIN_NAV.some((item) => item.key === tab) ? (tab as ClientTab) : "chat";
}

/** 以前单独成页的几个地址，现在都在设置里。 */
const LEGACY_SETTINGS_TABS: Record<string, SettingsSection> = { settings: "general", channels: "channels", account: "account" };

function hrefFor(tab: ClientTab, sessionId?: string | null) {
  const params = new URLSearchParams();
  if (tab !== "chat") params.set("tab", tab);
  if (tab === "chat" && sessionId) params.set("sessionId", sessionId);
  if (tab === "group" && sessionId) params.set("groupId", sessionId);
  if (tab === "project" && sessionId) params.set("projectId", sessionId);
  const query = params.toString();
  return `/claw-client${query ? `?${query}` : ""}`;
}

function SessionStatusIndicator({
  sessionId,
  pinned,
  hasClarify,
}: {
  sessionId: string;
  pinned: boolean;
  hasClarify: boolean;
}) {
  if (hasClarify || sessionId === "process-demo-clarify-stop") {
    return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f18619]" title="待确认" />;
  }
  if (sessionId === "process-demo-automation-interrupt") {
    return (
      <span className="inline-flex shrink-0 items-center gap-1" title="定时任务 · 已中断">
        <Clock className="h-3.5 w-3.5 text-[#646c85]" aria-hidden="true" />
        <span className="h-1.5 w-1.5 rounded-full bg-[#e52e2d]" />
      </span>
    );
  }
  if (sessionId === "queue-steer-demo") {
    return <Clock className="h-3.5 w-3.5 shrink-0 text-[#646c85]" aria-hidden="true" />;
  }
  if (sessionId === "process-demo-dashboard") {
    return <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#184ff2]" aria-hidden="true" />;
  }
  if (sessionId === "process-demo-all-events") {
    return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0cbf92]" title="已完成" />;
  }
  if (sessionId === "model-fallback-demo" || sessionId === "model-retired-demo") {
    return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e52e2d]" title="异常" />;
  }
  if (pinned) {
    return <Pin className="h-3.5 w-3.5 shrink-0 rotate-45 text-[#646c85]" aria-hidden="true" />;
  }
  return null;
}

/** 对话或项目的状态点：等人处理优先，其次是正在执行。 */
function WorkStatusDot({ waiting, running }: { waiting?: string; running: boolean }) {
  if (waiting) return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f18619]" title={waiting} />;
  if (running) return <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#184ff2]" aria-label="进行中" />;
  return null;
}

function ProjectList({ activeProjectId, creating }: { activeProjectId?: string | null; creating: boolean }) {
  const { projects: all } = useProjects();
  const projects = useMemo(() => [...all].sort((a, b) => b.updatedAt - a.updatedAt), [all]);
  return (
    <div className="shrink-0 px-3 pb-1">
      <div className="flex items-center justify-between px-2 pb-1.5 pt-2">
        <span className="text-[12px] font-normal text-[#646c85]">项目</span>
        <Link
          href={hrefFor("project-new")}
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-[6px] text-[#646c85] transition-colors hover:bg-[rgba(15,19,31,0.05)] hover:text-[#0f131f]",
            creating && "bg-[rgba(15,19,31,0.06)] text-[#0f131f]",
          )}
          aria-label="新建项目"
          title="新建项目"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>
      <div className="max-h-[156px] space-y-0.5 overflow-y-auto">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={hrefFor("project", project.id)}
            className={cn(
              "flex h-8 items-center gap-2 rounded-[8px] px-2 text-[13px] transition-colors",
              project.id === activeProjectId
                ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]"
                : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
            )}
            title={project.title}
          >
            <FolderKanban className="h-4 w-4 shrink-0 text-[#646c85]" strokeWidth={1.75} />
            <span className="min-w-0 flex-1 truncate">{project.title}</span>
            <WorkStatusDot waiting={projectSignal(project) === "attention" ? "等你处理" : undefined} running={projectSignal(project) === "running"} />
          </Link>
        ))}
        {!projects.length ? (
          <Link href={hrefFor("project-new")} className="block px-2 py-1.5 text-[12px] text-[#646c85] hover:text-[#184ff2]">
            还没有项目，点 + 新建
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function GroupList({ activeGroupId, creating }: { activeGroupId?: string | null; creating: boolean }) {
  const { groups } = useGroupChats();
  const ordered = useMemo(() => [...groups].sort((a, b) => b.updatedAt - a.updatedAt), [groups]);
  return (
    <div className="shrink-0 px-3 pb-1">
      <div className="flex items-center justify-between px-2 pb-1.5 pt-2">
        <span className="text-[12px] font-normal text-[#646c85]">群聊</span>
        <Link
          href={hrefFor("group-new")}
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-[6px] text-[#646c85] transition-colors hover:bg-[rgba(15,19,31,0.05)] hover:text-[#0f131f]",
            creating && "bg-[rgba(15,19,31,0.06)] text-[#0f131f]",
          )}
          aria-label="创建群聊"
          title="创建群聊"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
        </Link>
      </div>
      <div className="max-h-[188px] space-y-0.5 overflow-y-auto">
        {ordered.length ? (
          ordered.map((group) => {
            const selected = group.id === activeGroupId;
            return (
              <Link
                key={group.id}
                href={hrefFor("group", group.id)}
                className={cn(
                  "flex h-8 items-center gap-2 rounded-[8px] px-2 text-[13px] transition-colors",
                  selected
                    ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]"
                    : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
                )}
                title={group.name}
              >
                <GroupAvatar name={group.name} color={group.avatarColor} size={18} />
                <span className="min-w-0 flex-1 truncate">{group.name}</span>
                {pendingGroupApprovals(group, CURRENT_USER_ID).length ? <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f18619]" title="等你批准" /> : null}
              </Link>
            );
          })
        ) : (
          <Link href={hrefFor("group-new")} className="block px-2 py-1.5 text-[12px] text-[#9ca3b8] hover:text-[#184ff2]">
            还没有群聊，点 + 创建
          </Link>
        )}
      </div>
    </div>
  );
}

function BasicSessionList({
  activeSessionId,
  searchQuery = "",
}: {
  activeSessionId?: string | null;
  searchQuery?: string;
}) {
  const { sessions, setActiveSession } = useMyClaw();
  const clarifyRuntime = useClarifyRuntime();
  const { threads } = useWork();
  const query = searchQuery.trim().toLowerCase();
  const chats = threads.filter((thread) => thread.title.toLowerCase().includes(query)).sort((a, b) => b.updatedAt - a.updatedAt);
  const orderedSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? sessions.filter((item) => item.title.toLowerCase().includes(q)) : sessions;
    return [...filtered.filter((item) => item.pinned), ...filtered.filter((item) => !item.pinned)];
  }, [sessions, searchQuery]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-1">
      <div className="px-2 pb-1.5 pt-2 text-[12px] font-normal text-[#646c85]">历史会话</div>
      <div className="space-y-0.5">
        {chats.map((chat) => (
          <Link
            key={chat.id}
            href={hrefFor("chat", chat.id)}
            className={cn(
              "flex h-8 items-center gap-2 rounded-[8px] px-2 text-[13px] transition-colors",
              chat.id === activeSessionId
                ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]"
                : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
            )}
            title={chat.title}
          >
            <span className="min-w-0 flex-1 truncate">{chat.title}</span>
            <WorkStatusDot waiting={pendingApprovals(chat).length ? "等你批准" : undefined} running={threadRuns(chat).some((run) => run.status === "running")} />
          </Link>
        ))}
        {orderedSessions.length > 0 ? (
          orderedSessions.map((session) => {
            const selected = session.id === activeSessionId;
            const clarifyProjection = clarifyRuntime?.project(session.id) ?? null;
            return (
              <Link
                key={session.id}
                href={hrefFor("chat", session.id)}
                onClick={() => setActiveSession(session.id)}
                className={cn(
                  "group flex h-8 items-center gap-2 rounded-[8px] px-2 text-[13px] transition-colors",
                  selected
                    ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]"
                    : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
                )}
                title={session.title}
              >
                <span className="min-w-0 flex-1 truncate">{session.title}</span>
                {clarifyProjection && clarifyRuntime ? (
                  <ClarifyStatusCapsule projection={clarifyProjection} />
                ) : (
                  <SessionStatusIndicator
                    sessionId={session.id}
                    pinned={session.pinned}
                    hasClarify={session.kind === "clarify_demo"}
                  />
                )}
                <MoreHorizontal
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 text-[#646c85] transition-opacity",
                    selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
                  )}
                  aria-hidden="true"
                />
              </Link>
            );
          })
        ) : !chats.length ? (
          <p className="px-2 py-4 text-center text-xs text-[#9ca3b8]">无匹配会话</p>
        ) : null}
      </div>
    </div>
  );
}

function ClientSidebar({
  tab,
  sessionId,
  groupId,
  projectId,
  onOpenSettings,
  onLogout,
}: {
  tab: ClientTab;
  sessionId?: string | null;
  groupId?: string | null;
  projectId?: string | null;
  onOpenSettings: (section: SettingsSection) => void;
  onLogout: () => void;
}) {
  const [accountName, setAccountName] = useState(MY_CLAW_USER_DISPLAY_NAME);
  const [accountRole, setAccountRole] = useState("管理员");
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me")
      .then(async (response) =>
        response.ok
          ? (response.json() as Promise<{ user?: { displayName?: string; username?: string; role?: string } | null }>)
          : null,
      )
      .then((data) => {
        if (cancelled || !data?.user) return;
        if (data.user.displayName) setAccountName(data.user.displayName);
        if (data.user.role === "user") setAccountRole("成员");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const avatarInitial = accountName.slice(0, 1).toUpperCase() || "A";

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col transition-[width] duration-200 select-none",
        collapsed ? "w-[56px]" : "w-[200px]",
      )}
    >
      <div className={cn("flex h-14 items-center px-3 pt-1", collapsed ? "justify-center" : "justify-between gap-1")}>
        {!collapsed ? (
            <span className="flex min-w-0 items-center gap-2 px-1.5 py-1">
              <Image
                src={MY_CLAW_BRAND_ICON_SRC}
                alt={MY_CLAW_PRODUCT_NAME}
                width={24}
                height={24}
                className="h-6 w-6 shrink-0 rounded-[6px] object-cover"
                priority
              />
              <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#0f131f]">
                {MY_CLAW_PRODUCT_NAME}
              </span>
            </span>
        ) : null}
        <div className="flex items-center gap-0.5">
          {!collapsed ? (
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                if (searchOpen) setSearchQuery("");
              }}
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-[6px] text-[#292f42] transition-colors hover:bg-[rgba(15,19,31,0.05)]",
                searchOpen && "bg-[rgba(15,19,31,0.06)]",
              )}
              aria-label="搜索会话"
              title="搜索会话"
            >
              <Search className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#292f42] transition-colors hover:bg-[rgba(15,19,31,0.05)]"
            aria-label={collapsed ? "展开侧栏" : "收起侧栏"}
            title={collapsed ? "展开侧栏" : "收起侧栏"}
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {!collapsed && searchOpen ? (
        <div className="px-3 pb-2">
          <div className="flex h-8 items-center gap-1.5 rounded-[8px] border border-[#dfe2eb] bg-white px-2.5 focus-within:border-[#184ff2]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#9ca3b8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="搜索会话名称"
              autoFocus
              className="min-w-0 flex-1 bg-transparent text-[12px] text-[#292f42] outline-none placeholder:text-[#9ca3b8]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[#9ca3b8] hover:text-[#292f42]"
                aria-label="清空搜索"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <nav className={cn("space-y-0.5 pb-2 pt-1", collapsed ? "px-2" : "px-3")} aria-label="主导航">
        {MAIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = item.key === "chat" ? tab === "chat" && !sessionId : item.key === tab;
          return (
            <Link
              key={item.key}
              href={hrefFor(item.key)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex h-8 items-center gap-2 rounded-[8px] text-[13px] transition-colors",
                collapsed ? "justify-center px-0" : "px-2",
                active
                  ? "bg-[rgba(15,19,31,0.06)] font-medium text-[#0f131f]"
                  : "text-[#292f42] hover:bg-[rgba(15,19,31,0.04)] hover:text-[#0f131f]",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      {!collapsed ? (
        <>
          <ProjectList activeProjectId={tab === "project" ? projectId : null} creating={tab === "project-new"} />
          <GroupList activeGroupId={tab === "group" ? groupId : null} creating={tab === "group-new"} />
          <BasicSessionList activeSessionId={tab === "chat" ? sessionId : null} searchQuery={searchQuery} />
        </>
      ) : (
        <div className="flex-1" />
      )}

      <div className={cn("py-3", collapsed ? "px-2" : "px-3")}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                "flex w-full items-center rounded-[8px] py-1.5 text-left transition-colors hover:bg-[rgba(15,19,31,0.04)]",
                collapsed ? "justify-center px-0" : "gap-2 px-2",
              )}
              aria-label="账号菜单"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e3e7f1] text-[12px] font-medium text-[#292f42]">
                {avatarInitial}
              </span>
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#0f131f]">
                    {accountName}
                  </span>
                  <MoreHorizontal className="h-4 w-4 shrink-0 text-[#646c85]" />
                </>
              ) : null}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            side="top"
            sideOffset={8}
            className="w-[216px] rounded-[12px] border border-[#ebeef5] bg-white p-1.5 shadow-[0_10px_30px_rgba(15,19,31,0.10)]"
          >
            <div className="flex items-center gap-2.5 px-2 py-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e3e7f1] text-[13px] font-medium text-[#292f42]">
                {avatarInitial}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[13px] font-semibold text-[#0f131f]">{accountName}</span>
                  <span className="shrink-0 rounded-[4px] bg-[#9ca3b8] px-1.5 py-0.5 text-[10px] leading-none text-white">
                    {accountRole}
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#9ca3b8]">总公司/市场部</div>
              </div>
            </div>
            <DropdownMenuSeparator className="my-1 bg-[#ebeef5]" />
            <DropdownMenuItem
              onClick={() => onOpenSettings("account")}
              className="h-8 cursor-pointer rounded-[6px] px-2 text-[13px] text-[#292f42]"
            >
              <UserRound className="h-4 w-4 text-[#646c85]" />
              我的账号
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onOpenSettings("general")}
              className="h-8 cursor-pointer rounded-[6px] px-2 text-[13px] text-[#292f42]"
            >
              <Settings className="h-4 w-4 text-[#646c85]" />
              设置
            </DropdownMenuItem>
            <DropdownMenuSeparator className="my-1 bg-[#ebeef5]" />
            <DropdownMenuItem
              onClick={onLogout}
              className="h-8 cursor-pointer rounded-[6px] px-2 text-[13px] text-[#292f42] focus:text-[#e52e2d]"
            >
              <LogOut className="h-4 w-4 text-[#646c85]" />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}

interface ClawClientWorkbenchProps {
  tab: string | null;
  sessionId?: string | null;
  messageId?: string | null;
  groupId?: string | null;
  projectId?: string | null;
  taskId?: string | null;
  fromChatId?: string | null;
  teamId?: string | null;
  /** 新对话里预先选好的 Agent */
  agentId?: string | null;
  settings?: string | null;
}

export function ClawClientWorkbench(props: ClawClientWorkbenchProps) {
  return (
    <GroupChatProvider>
      <ClawClientWorkbenchInner {...props} />
    </GroupChatProvider>
  );
}

function ClawClientWorkbenchInner({ tab: rawTab, sessionId, messageId, groupId, projectId, taskId, fromChatId, teamId, agentId, settings }: ClawClientWorkbenchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { threads, startChat } = useWork();
  useWorkProgress();
  useProjectProgress();
  const [modelEntry, setModelEntry] = useState<{ id: number; view: "list" | "add"; type: PersonalModelType }>({ id: 0, view: "list", type: "chat" });
  const [loggingOut, setLoggingOut] = useState(false);
  const settingsSection = parseSettingsSection(settings) ?? LEGACY_SETTINGS_TABS[rawTab ?? ""] ?? null;

  /** 设置盖在当前页面上，返回时地址里只去掉 settings。 */
  const showSettings = useCallback(
    (section: SettingsSection | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (LEGACY_SETTINGS_TABS[params.get("tab") ?? ""]) params.delete("tab");
      if (section) params.set("settings", section);
      else params.delete("settings");
      const query = params.toString();
      router.push(`/claw-client${query ? `?${query}` : ""}`);
    },
    [router, searchParams],
  );

  useEffect(() => {
    function openModelSettings(event: Event) {
      const detail = (event as CustomEvent<{ view?: "list" | "add"; modelType?: PersonalModelType }>).detail;
      setModelEntry((current) => ({ id: current.id + 1, view: detail?.view === "add" ? "add" : "list", type: detail?.modelType ?? "chat" }));
      showSettings("models");
    }
    window.addEventListener(OPEN_PERSONAL_MODEL_SETTINGS_EVENT, openModelSettings);
    return () => window.removeEventListener(OPEN_PERSONAL_MODEL_SETTINGS_EVENT, openModelSettings);
  }, [showSettings]);

  const tab = normalizeTab(rawTab);
  const thread = tab === "chat" ? threads.find((item) => item.id === sessionId) : undefined;
  let content: React.ReactNode;
  if (thread) content = <WorkChatPage key={thread.id} thread={thread} />;
  else if (tab === "chat") {
    content = (
      <ChatWorkspace
        sessionId={sessionId}
        messageId={messageId}
        personalMode
        modelErrorDemo={sessionId === "model-fallback-demo" ? "unavailable" : sessionId === "model-retired-demo" ? "retired" : undefined}
        onStartChat={(input) => router.push(hrefFor("chat", startChat(input)))}
        initialAgentId={agentId}
      />
    );
  }
  else if (tab === "workspace") content = <ClawClientWorkspacePage />;
  else if (tab === "capabilities") {
    const initialType =
      rawTab === "skills" || rawTab === "plugins" || rawTab === "ontology" ? rawTab : "agents";
    content = <MyClawCapabilitiesPage initialType={initialType} />;
  }
  else if (tab === "automation") content = <MyClawAutomationWorkbench chatBasePath="/claw-client" />;
  else if (tab === "knowledge") content = <ClawClientKnowledgePage />;
  else if (tab === "group-new") content = <GroupCreatePage />;
  else if (tab === "group") content = <GroupChatPage key={groupId ?? "none"} groupId={groupId ?? null} />;
  else if (tab === "project-new") content = <ProjectCreatePage key={fromChatId ?? teamId ?? "new"} fromChatId={fromChatId} teamId={teamId} />;
  else content = <ProjectPage key={projectId ?? "none"} projectId={projectId ?? null} initialTaskId={taskId} />;

  return (
    <div className="relative flex h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(166,192,254,0.22),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(202,184,255,0.18),transparent_45%),linear-gradient(180deg,#f5f7fc_0%,#f7f9ff_100%)]">
      <ClientSidebar
        tab={tab}
        sessionId={sessionId}
        groupId={groupId}
        projectId={projectId}
        onOpenSettings={showSettings}
        onLogout={() => {
          if (loggingOut) return;
          setLoggingOut(true);
          void fetch("/api/auth/logout", { method: "POST" }).finally(() => { router.replace("/login"); router.refresh(); setLoggingOut(false); });
        }}
      />
      <main className="my-2 mr-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-[#ebeef5] bg-white shadow-[0_2px_12px_rgba(15,19,31,0.04)]">
        {content}
      </main>
      {settingsSection ? (
        <div className="absolute inset-0 z-40 bg-white">
          <ClawClientSettingsPage key={modelEntry.id} section={settingsSection} onSectionChange={showSettings} onClose={() => showSettings(null)} initialModelView={modelEntry.view} initialModelType={modelEntry.type} />
        </div>
      ) : null}
    </div>
  );
}
