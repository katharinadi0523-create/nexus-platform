"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import {
  Activity,
  AppWindow,
  BookA,
  BookOpenText,
  Bot,
  Building2,
  Check,
  ChevronDown,
  Database,
  ExternalLink,
  FileCode,
  FileText,
  History,
  Key,
  KeyRound,
  Library,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  Shield,
  Shrimp,
  Sparkles,
  Tag,
  Workflow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GlobalHeader } from "@/components/layout/global-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface MenuItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  external?: boolean;
  disabled?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
  dividerTop?: boolean;
}

const WORKSPACE_OPTIONS = [
  "组织1/组织2/空间",
  "中国电子云/研发中心/Agent空间",
  "中国电子云/业务交付/生产空间",
];

const menuGroups: MenuGroup[] = [
  {
    title: "AI资产库",
    items: [
      {
        key: "AppMarketplace",
        label: "应用广场",
        icon: AppWindow,
        href: "/app-marketplace",
      },
      {
        key: "ToolMarketplace",
        label: "组件广场",
        icon: Puzzle,
        href: "/tool-marketplace",
      },
      {
        key: "SkillsPlaza",
        label: "技能广场",
        icon: Sparkles,
        href: "/skills-hub",
      },
    ],
  },
  {
    title: "应用管理",
    items: [
      {
        key: "ClawHubNext",
        label: "Claw",
        icon: Shrimp,
        href: "/claw-hub-next",
      },
      {
        key: "Agent",
        label: "智能体",
        icon: Bot,
        href: "/agent",
      },
      {
        key: "MultiAgent",
        label: "多智能体",
        icon: Network,
        href: "/multi-agent",
      },
      {
        key: "Trace",
        label: "智能体观测",
        icon: History,
        href: "/trace",
      },
    ],
  },
  {
    title: "资源管理",
    items: [
      {
        key: "SkillsManagement",
        label: "技能管理",
        icon: Sparkles,
        href: "/skills-management",
      },
      {
        key: "MCPManagement",
        label: "MCP管理",
        icon: Network,
        href: "/mcp-management",
      },
      {
        key: "OpenAPI",
        label: "OpenAPI管理",
        icon: FileCode,
        href: "/openapi-management",
      },
      {
        key: "Workflow",
        label: "工作流",
        icon: Workflow,
        href: "/workflow",
      },
      {
        key: "KnowledgeBase",
        label: "知识库",
        icon: Library,
        href: "/knowledge-base",
      },
      {
        key: "DataBase",
        label: "数据库",
        icon: Database,
        href: "/database",
      },
      {
        key: "TermBank",
        label: "术语库",
        icon: BookA,
        href: "/term-bank",
      },
      {
        key: "CredentialVault",
        label: "凭证库",
        icon: KeyRound,
        href: "/credential-vault",
      },
    ],
  },
  {
    title: "业务管理",
    dividerTop: true,
    items: [
      {
        key: "ServiceMonitoring",
        label: "服务监控",
        icon: Activity,
        href: "/service-monitoring",
      },
      {
        key: "SpaceOperations",
        label: "空间运营",
        icon: Building2,
        href: "/space-operations",
      },
      {
        key: "TagManagement",
        label: "标签管理",
        icon: Tag,
        href: "/tag-management",
      },
      {
        key: "ApiKey",
        label: "API Key管理",
        icon: Key,
        href: "/api-key",
      },
      {
        key: "ApiDocs",
        label: "API 文档",
        icon: BookOpenText,
        href: "/api-docs",
        external: true,
      },
    ],
  },
  {
    title: "安全防护",
    items: [
      {
        key: "KeywordLibrary",
        label: "安全词库",
        icon: FileText,
        href: "/security/keyword-library",
      },
      {
        key: "ProtectionTask",
        label: "防护任务",
        icon: Shield,
        href: "/security/protection-task",
      },
    ],
  },
];

function Sidebar({
  collapsed,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  const pathname = usePathname();
  const [selectedWorkspace, setSelectedWorkspace] = useState(WORKSPACE_OPTIONS[0]);

  return (
    <div className="relative flex h-full flex-col bg-[#f5f7fc]">
      {/* Scrollable Navigation */}
      <nav
        className={cn(
          "flex-1 overflow-y-auto pt-6 pb-10",
          collapsed ? "px-2" : "px-3"
        )}
      >
        {/* Top Workspace Selector */}
        {!collapsed ? (
          <div className="mb-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex h-8 w-full items-center justify-between gap-1 rounded-[4px] border border-[#dfe2eb] bg-white px-3 text-left text-[14px] leading-[22px] text-[#0f131f] transition-colors hover:border-[#c3c7d4]"
                  title={selectedWorkspace}
                >
                  <span className="min-w-0 flex-1 truncate">{selectedWorkspace}</span>
                  <ChevronDown className="size-4 shrink-0 text-[#646c85]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-[220px]">
                {WORKSPACE_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option}
                    onSelect={() => setSelectedWorkspace(option)}
                    className="flex items-center justify-between gap-2 text-[13px]"
                  >
                    <span className="truncate">{option}</span>
                    {selectedWorkspace === option ? (
                      <Check className="size-3.5 shrink-0 text-[#184ff2]" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <div className="mb-2 flex justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex size-9 items-center justify-center rounded-[4px] border border-[#dfe2eb] bg-white text-[#292f42] hover:border-[#c3c7d4]"
                  title={selectedWorkspace}
                >
                  <Building2 className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" className="w-[220px]">
                {WORKSPACE_OPTIONS.map((option) => (
                  <DropdownMenuItem
                    key={option}
                    onSelect={() => setSelectedWorkspace(option)}
                    className="flex items-center justify-between gap-2 text-[13px]"
                  >
                    <span className="truncate">{option}</span>
                    {selectedWorkspace === option ? (
                      <Check className="size-3.5 shrink-0 text-[#184ff2]" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}

        <div className="space-y-1">
          {menuGroups.map((group) => (
            <div
              key={group.title}
              className={cn(
                group.dividerTop && "mt-2 border-t border-[#dfe2eb] pt-2"
              )}
            >
              {!collapsed ? (
                <div className="px-2 pt-2 pb-1 text-[12px] leading-[22px] font-normal text-[#646c85]">
                  {group.title}
                </div>
              ) : null}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  if (item.disabled) {
                    return (
                      <div
                        key={item.key}
                        className={cn(
                          "flex cursor-not-allowed items-center rounded-[4px] p-2 text-[14px] leading-[22px] text-[#9ca3b8]",
                          collapsed ? "justify-center" : "gap-2"
                        )}
                        title="正在集成中，敬请期待"
                      >
                        <Icon className="size-[18px] shrink-0 text-[#9ca3b8]" />
                        {!collapsed ? (
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        ) : null}
                      </div>
                    );
                  }

                  const href = item.href!;
                  const isActive =
                    pathname === href || pathname.startsWith(`${href}/`);
                  const linkClassName = cn(
                    "flex items-center rounded-[4px] border p-2 text-[14px] leading-[22px] transition-colors",
                    collapsed ? "justify-center" : "gap-2",
                    isActive
                      ? "border-[#ebeef5] bg-white font-semibold text-[#184ff2]"
                      : "border-transparent font-normal text-[#292f42] hover:bg-white/70 hover:text-[#0f131f]"
                  );

                  if (item.external) {
                    return (
                      <a
                        key={item.key}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={linkClassName}
                        title={collapsed ? item.label : undefined}
                      >
                        <Icon
                          className={cn(
                            "size-[18px] shrink-0",
                            isActive ? "text-[#184ff2]" : "text-[#292f42]"
                          )}
                        />
                        {!collapsed ? (
                          <>
                            <span className="min-w-0 flex-1 truncate">{item.label}</span>
                            <ExternalLink className="ml-auto size-3 shrink-0 text-[#9ca3b8]" />
                          </>
                        ) : null}
                      </a>
                    );
                  }

                  return (
                    <Link
                      key={item.key}
                      href={href}
                      className={linkClassName}
                      title={collapsed ? item.label : undefined}
                    >
                      <Icon
                        className={cn(
                          "size-[18px] shrink-0",
                          isActive ? "text-[#184ff2]" : "text-[#292f42]"
                        )}
                      />
                      {!collapsed ? (
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* Bottom Fade Mask */}
      <div className="pointer-events-none absolute right-0 bottom-[52px] left-0 h-8 bg-gradient-to-b from-transparent to-[#f5f7fc]" />

      {/* Collapse Button */}
      <div className="relative z-10 flex items-center bg-[#f5f7fc] p-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
          title={collapsed ? "展开侧边栏" : "收起侧边栏"}
          className={cn(
            "flex items-center rounded-[4px] p-2 text-[#292f42] transition-colors hover:bg-white/80 hover:text-[#0f131f]",
            collapsed ? "w-full justify-center" : "w-full"
          )}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5" />
          ) : (
            <PanelLeftClose className="size-5" />
          )}
        </button>
      </div>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isClawDetailPage = pathname.startsWith("/claw-hub-next/claws/");
  const isMultiAgentCreatePage = pathname.startsWith("/multi-agent/create");
  const isSpaceOperationsPage = pathname.startsWith("/space-operations");
  /** 应用广场「使用」页：保留顶栏，隐藏左侧目录，接近全屏 */
  const isAppMarketplaceUsagePage =
    pathname.startsWith("/app-marketplace/") && pathname !== "/app-marketplace";
  /** 仅技能广场（/skills-hub、/skills）：柔蓝白渐变壳底 */
  const isSkillsPlazaPage =
    pathname.startsWith("/skills-hub") || pathname === "/skills";
  const isSkillsManagementPage = pathname.startsWith("/skills-management");
  const isOpenApiManagementPage = pathname.startsWith("/openapi-management");
  const isMCPManagementPage =
    pathname.startsWith("/mcp-management") ||
    pathname.startsWith("/external-services");
  const isCredentialVaultPage = pathname.startsWith("/credential-vault");

  if (isClawDetailPage || isMultiAgentCreatePage) {
    return (
      <>
        <main className="h-screen min-h-0 overflow-hidden bg-slate-50">{children}</main>
        <Toaster position="top-center" />
      </>
    );
  }

  return (
    <>
      <GlobalHeader />
      <div
        className={cn(
          "flex h-screen overflow-hidden pt-[56px]",
          isSkillsPlazaPage
            ? "bg-[#f3f7fe]"
            : isSkillsManagementPage ||
                isOpenApiManagementPage ||
                isSpaceOperationsPage ||
                isMCPManagementPage ||
                isCredentialVaultPage
              ? "bg-white"
              : "bg-slate-50"
        )}
      >
        {/* 左侧侧边栏: 默认宽度 200px, 可折叠至 56px；应用使用页隐藏 */}
        {!isAppMarketplaceUsagePage ? (
          <aside
            className={cn(
              "z-40 hidden h-[calc(100vh-56px)] flex-none border-r border-[#dfe2eb] bg-[#f5f7fc] transition-[width] duration-200 md:block",
              sidebarCollapsed ? "w-[56px]" : "w-[200px]"
            )}
          >
            <Sidebar
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            />
          </aside>
        ) : null}
        {/* 右侧主体: 自动填满剩余空间 */}
        <main
          className={cn(
            "relative flex h-[calc(100vh-56px)] min-h-0 flex-1 flex-col overflow-hidden",
            isSkillsPlazaPage && "bg-[#f3f7fe]",
            (isSkillsManagementPage ||
              isOpenApiManagementPage ||
              isSpaceOperationsPage ||
              isMCPManagementPage ||
              isCredentialVaultPage ||
              isAppMarketplaceUsagePage) &&
              "bg-white"
          )}
        >
          <div
            className={cn(
              "flex-1",
              isClawDetailPage
                ? "px-6 pt-6 pb-0"
                : isAppMarketplaceUsagePage ||
                    isMCPManagementPage ||
                    isSkillsManagementPage ||
                    isCredentialVaultPage
                  ? "p-0"
                  : "p-6",
              isSkillsPlazaPage &&
                "bg-[radial-gradient(ellipse_at_top_right,#e3f0ff_0%,#f3f7fe_42%,#f8fafd_100%)]",
              (isSkillsManagementPage ||
                isOpenApiManagementPage ||
                isSpaceOperationsPage ||
                isMCPManagementPage ||
                isCredentialVaultPage ||
                isAppMarketplaceUsagePage) &&
                "bg-white",
              isClawDetailPage ||
                isSpaceOperationsPage ||
                isAppMarketplaceUsagePage
                ? "min-h-0 overflow-hidden"
                : "overflow-y-auto"
            )}
          >
            {children}
          </div>
        </main>
      </div>
      <Toaster position="top-center" />
    </>
  );
}
