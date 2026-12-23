"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Bell, BookOpenText, HelpCircle, MessageSquareText } from "lucide-react";
import { GlobalHeaderUserMenu } from "@/components/layout/global-header-user-menu";
import { HOME_PATH } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface PlatformNavItem {
  key: string;
  label: string;
  href: string;
  external?: boolean;
}

/** 只列 AF 和公共底座，其他平台的页面不在这个顶栏里。 */
const platformNavItems: PlatformNavItem[] = [
  { key: "app-dev", label: "应用开发平台", href: HOME_PATH },
  { key: "base", label: "基础管控", href: "https://aibase.andywork.top/organization", external: true },
];

const OTHER_PLATFORM_PREFIXES = ["/model-dev", "/ai-assets", "/data-gov", "/vision", "/coming-soon"];

const headerActionClassName =
  "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2.5 text-[14px] leading-[22px] whitespace-nowrap text-[#292f42] transition-colors hover:bg-[#0f131f]/[0.04] hover:text-[#0f131f]";

export function GlobalHeader() {
  const pathname = usePathname();
  const inAppDev = !OTHER_PLATFORM_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return (
    <header className="fixed top-0 right-0 left-0 z-50 h-[56px] bg-[#f5f7fc] bg-[linear-gradient(90deg,transparent_45%,#e8effe_100%)]">
      <div className="flex h-full items-center justify-between gap-4 pr-4 pl-4">
        <div className="flex h-full min-w-0 items-center gap-4">
          <Link href={HOME_PATH} className="shrink-0 text-[16px] leading-6 font-semibold text-[#0f131f]">
            AI平台
          </Link>

          <nav aria-label="平台切换" className="flex h-full items-center gap-1">
            {platformNavItems.map((item) => {
              const isActive = item.key === "app-dev" && inAppDev;
              const linkClassName = cn(
                "flex h-9 items-center rounded-[8px] px-4 text-[14px] leading-[22px] whitespace-nowrap transition-colors",
                isActive
                  ? "bg-[#0f131f]/[0.06] font-semibold text-[#0f131f]"
                  : "text-[#4a5169] hover:bg-[#0f131f]/[0.04] hover:text-[#0f131f]"
              );

              return item.external ? (
                <a key={item.key} href={item.href} target="_blank" rel="noopener noreferrer" className={linkClassName}>
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isActive ? "true" : undefined}
                  className={linkClassName}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Side Utilities */}
        <div className="flex h-full shrink-0 items-center gap-3">
          <div className="flex items-center gap-1">
            <a href="/claw-client" target="_blank" rel="noopener noreferrer" className={headerActionClassName}>
              <MessageSquareText className="size-4 shrink-0" />
              <span>我的 Claw</span>
              <ArrowUpRight className="size-3.5 shrink-0 text-[#646c85]" />
            </a>
            <a href="/api-docs" target="_blank" rel="noopener noreferrer" className={headerActionClassName}>
              <BookOpenText className="size-4 shrink-0" />
              <span>开发者资源</span>
            </a>
          </div>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center justify-center text-[#292f42] transition-colors hover:text-[#0f131f]"
                title="帮助与支持"
              >
                <HelpCircle className="size-5" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-3 text-sm text-[#292f42]" side="bottom" align="end">
              <div className="space-y-2">
                <div className="font-semibold text-[#0f131f]">帮助与支持</div>
                <p className="text-xs leading-5 text-[#646c85]">
                  可通过顶部「开发者资源」查看接入指南与 API 参考，或在「API Key 管理」中创建调用凭证。
                </p>
                <div className="flex flex-col gap-1 border-t border-[#ebeef5] pt-2 text-xs">
                  <Link
                    href="/api-key"
                    className="rounded-[4px] px-2 py-1 text-[#292f42] transition-colors hover:bg-[#f5f7fc] hover:text-[#184ff2]"
                  >
                    前往 API Key 管理
                  </Link>
                  <Link
                    href="/claw-hub-next"
                    className="rounded-[4px] px-2 py-1 text-[#292f42] transition-colors hover:bg-[#f5f7fc] hover:text-[#184ff2]"
                  >
                    前往 Agent
                  </Link>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="relative flex items-center justify-center text-[#292f42] transition-colors hover:text-[#0f131f]"
                title="通知消息"
              >
                <Bell className="size-5" />
                <span className="absolute -top-[3px] left-[12px] size-[8px] rounded-full bg-[#e52e2d]" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-3 text-sm text-[#292f42]" side="bottom" align="end">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0f131f]">平台通知</span>
                  <span className="rounded bg-[#edf5ff] px-1.5 py-0.5 text-[11px] font-medium text-[#184ff2]">
                    1 条未读
                  </span>
                </div>
                <a
                  href="/api-docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-[4px] border border-[#ebeef5] bg-[#fafbfd] p-2.5 transition-colors hover:border-[#c3c7d4]"
                >
                  <div className="text-xs font-medium text-[#0f131f]">
                    开发者资源已上线
                  </div>
                  <div className="mt-1 text-[11px] leading-4 text-[#646c85]">
                    提供快速开始、Claw 开发指南与完整 API 参考，替代原 PDF 接口说明。
                  </div>
                </a>
              </div>
            </PopoverContent>
          </Popover>

          <GlobalHeaderUserMenu />
        </div>
      </div>
    </header>
  );
}
