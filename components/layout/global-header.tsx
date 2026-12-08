"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, BookOpenText, HelpCircle } from "lucide-react";
import { GlobalHeaderUserMenu } from "@/components/layout/global-header-user-menu";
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

const platformNavItems: PlatformNavItem[] = [
  { key: "app-center", label: "应用中心", href: "/ai-assets" },
  { key: "data-intel", label: "全模态数据智能", href: "https://mdp.mydemo.top/", external: true },
  { key: "ontology", label: "本体构建与运营", href: "/coming-soon" },
  { key: "model-dev", label: "模型开发", href: "/model-dev/online-services" },
  { key: "app-dev", label: "应用开发", href: "/claw-hub-next" },
  { key: "platform-mgmt", label: "基础管控", href: "https://aibase.andywork.top/organization", external: true },
];

export function GlobalHeader() {
  const pathname = usePathname();

  const getActivePlatform = () => {
    if (pathname.startsWith("/model-dev")) return "model-dev";
    if (pathname.startsWith("/ai-assets")) return "app-center";
    if (pathname.startsWith("/data-gov")) return "data-intel";
    if (pathname.startsWith("/vision") || pathname.startsWith("/coming-soon")) return "ontology";
    if (pathname.startsWith("/base-control")) return "platform-mgmt";
    return "app-dev";
  };

  const activePlatform = getActivePlatform();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-[56px] border-b border-[#dfe2eb] bg-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.08)]">
      <div className="flex h-full items-center justify-between px-4">
        <div className="flex h-full items-center gap-6">
          {/* Brand Logo */}
          <Link href="/claw-hub-next" className="flex h-[28px] shrink-0 items-center gap-[6px]">
            <img
              src="/icons/cecloud-ue-logo.svg"
              alt="中国电子云"
              className="h-[18px] w-[123px] shrink-0"
            />
            <span className="text-[16px] leading-[22px] font-normal text-[#0f131f]">|</span>
            <span className="text-[16px] leading-[24px] font-semibold whitespace-nowrap text-[#0f131f]">
              AI平台
            </span>
          </Link>

          {/* Platform Navigation Menu */}
          <nav className="flex h-full items-center overflow-x-auto">
            {platformNavItems.map((item) => {
              const isActive = activePlatform === item.key;
              const linkClassName = cn(
                "flex h-full items-center px-4 text-[14px] leading-[22px] whitespace-nowrap transition-colors",
                isActive
                  ? "font-semibold text-[#0f131f]"
                  : "font-normal text-[#292f42] hover:text-[#0f131f]"
              );

              if (item.external) {
                return (
                  <a
                    key={item.key}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClassName}
                  >
                    {item.label}
                  </a>
                );
              }

              return (
                <Link key={item.key} href={item.href} className={linkClassName}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Side Utilities */}
        <div className="flex h-full shrink-0 items-center gap-3">
          <a
            href="/api-docs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[30px] items-center gap-1.5 rounded-[4px] border border-[#d4e2fc] bg-[#edf5ff] px-2.5 text-[13px] font-medium whitespace-nowrap text-[#184ff2] transition-colors hover:bg-[#dcebff]"
          >
            <BookOpenText className="size-3.5 shrink-0" />
            <span>API 文档</span>
          </a>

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
                  可通过顶部「API 文档」进入接口参考与在线调试，或在「API Key 管理」中创建调用凭证。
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
                    前往 Claw 管理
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
                    Claw API 文档与在线调试已上线
                  </div>
                  <div className="mt-1 text-[11px] leading-4 text-[#646c85]">
                    涵盖智能体发现、对话与运行、会话历史与文件产物接口，并支持 OpenAI Responses 协议兼容。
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
