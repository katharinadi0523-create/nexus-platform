"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Toaster } from "sonner";
import { AiuxMessageRoot, AiuxRoot } from "@/components/aiux/providers/AiuxRoot";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { GlobalHeader } from "@/components/layout/global-header";
import { isFullBleed } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";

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
  const isMCPManagementPage =
    pathname.startsWith("/mcp-management") ||
    pathname.startsWith("/external-services");
  const isCredentialVaultPage = pathname.startsWith("/credential-vault");
  const isFullBleedPage = isFullBleed(pathname);

  if (isClawDetailPage || isMultiAgentCreatePage) {
    return (
      <AiuxRoot>
        <main className="relative h-screen min-h-0 overflow-hidden bg-slate-50">
          <AiuxMessageRoot />
          {children}
        </main>
        <Toaster position="top-center" />
      </AiuxRoot>
    );
  }

  return (
    <AiuxRoot>
      <GlobalHeader />
      <div className="flex h-screen overflow-hidden bg-[#f5f7fc] bg-[radial-gradient(70%_30%_at_80%_100%,#d9dafb_0%,transparent_100%)] pt-[56px]">
        {/* 默认宽 200px，可收起至 56px；应用使用页隐藏 */}
        {!isAppMarketplaceUsagePage ? (
          <aside
            className={cn(
              "z-40 hidden h-full flex-none transition-[width] duration-200 md:block",
              sidebarCollapsed ? "w-[56px]" : "w-[200px]"
            )}
          >
            <AppSidebar
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
            />
          </aside>
        ) : null}
        <main
          className={cn(
            "relative mr-2 mb-2 ml-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-[#dfe2eb]/70 bg-white md:ml-0",
            isAppMarketplaceUsagePage && "md:ml-2",
            isSkillsPlazaPage && "bg-[#f3f7fe]"
          )}
        >
          <AiuxMessageRoot />
          <div
            className={cn(
              "min-h-0 flex-1",
              isFullBleedPage ||
                isAppMarketplaceUsagePage ||
                isMCPManagementPage ||
                isSkillsManagementPage ||
                isCredentialVaultPage
                ? "p-0"
                : "p-6",
              isSkillsPlazaPage &&
                "bg-[radial-gradient(ellipse_at_top_right,#e3f0ff_0%,#f3f7fe_42%,#f8fafd_100%)]",
              isSpaceOperationsPage || isAppMarketplaceUsagePage ? "overflow-hidden" : "overflow-y-auto"
            )}
          >
            {children}
          </div>
        </main>
      </div>
      <Toaster position="top-center" />
    </AiuxRoot>
  );
}
