"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpenText,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Info,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  Search,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { API_PROTOCOL_BUNDLES, serializeDocToMarkdown } from "@/lib/api-docs";
import type { ApiEndpointDoc, ApiProtocolId, HttpMethod } from "@/lib/api-docs/types";
import { ApiCodePanel, type CodeLanguage } from "./api-code-panel";
import { ApiGuideRenderer } from "./api-guide-renderer";
import { ApiParamTree } from "./api-param-tree";
import { cn } from "@/lib/utils";

const STORAGE_LANG_KEY = "nexus_api_docs_code_lang";

function MethodBadge({ method }: { method: HttpMethod }) {
  const styles =
    method === "GET"
      ? "bg-[#e8ffea] text-[#009a29]"
      : method === "DELETE"
        ? "bg-[#fff1f0] text-[#d93025]"
        : "bg-[#edf5ff] text-[#184ff2]";
  const shortText = method === "DELETE" ? "DEL" : method;

  return (
    <span
      className={cn(
        "inline-flex w-[34px] shrink-0 items-center justify-center rounded-[3px] px-1 py-0.5 font-mono text-[10px] font-semibold leading-none",
        styles
      )}
    >
      {shortText}
    </span>
  );
}

export function ApiDocsWorkbench() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialProtocolParam = searchParams.get("protocol");
  const initialProtocol: ApiProtocolId =
    initialProtocolParam === "openai-compat" ? "openai-compat" : "claw-v1";
  const initialDocParam = searchParams.get("doc") ?? "";

  const [protocol, setProtocol] = useState<ApiProtocolId>(initialProtocol);
  const bundle = API_PROTOCOL_BUNDLES[protocol];

  const [activeDocId, setActiveDocId] = useState<string>(() => {
    if (initialDocParam && API_PROTOCOL_BUNDLES[initialProtocol].items[initialDocParam]) {
      return initialDocParam;
    }
    return API_PROTOCOL_BUNDLES[initialProtocol].orderedIds[0];
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [baseUrl, setBaseUrl] = useState(bundle.baseUrlPlaceholder);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    claw: true,
    kb: false,
  });
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [language, setLanguage] = useState<CodeLanguage>("curl");
  const [codePanelMode, setCodePanelMode] = useState<"examples" | "try-it">("examples");
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [copiedEndpoint, setCopiedEndpoint] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const activeNavRef = useRef<HTMLButtonElement>(null);

  // Persist language choice in localStorage
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_LANG_KEY) as CodeLanguage | null;
      if (saved && ["curl", "python", "typescript", "go"].includes(saved)) {
        setLanguage(saved);
      }
    } catch {
      // ignore storage access error
    }
  }, []);

  const handleLanguageChange = (nextLang: CodeLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch {
      // ignore
    }
  };

  // Sync URL query params cleanly
  const selectDoc = useCallback(
    (nextProtocol: ApiProtocolId, nextDocId: string) => {
      setProtocol(nextProtocol);
      setActiveDocId(nextDocId);
      setCodePanelMode("examples");
      const params = new URLSearchParams();
      params.set("protocol", nextProtocol);
      params.set("doc", nextDocId);
      router.replace(`/api-docs?${params.toString()}`, { scroll: false });
      rightPaneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    },
    [router]
  );

  const handleSwitchProtocol = (nextProtocol: ApiProtocolId) => {
    if (nextProtocol === protocol) return;
    const nextBundle = API_PROTOCOL_BUNDLES[nextProtocol];
    selectDoc(nextProtocol, nextBundle.orderedIds[0]);
  };

  const activeDoc = bundle.items[activeDocId] ?? bundle.items[bundle.orderedIds[0]];

  // Keyboard shortcut Cmd/Ctrl+K or '/' to focus search
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (!isTyping && event.key === "/") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll active left nav item into view
  useEffect(() => {
    activeNavRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeDocId, protocol]);

  // Filtered groups based on search query
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return bundle.groups;

    return bundle.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          const doc = bundle.items[item.id];
          const haystack = [
            item.title,
            item.shortLabel ?? "",
            doc?.summary ?? "",
            doc?.kind === "endpoint" ? doc.path : "",
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(q);
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [bundle, searchQuery]);

  const guideGroup = filteredGroups.find((g) => g.id === "guide") ?? null;
  const clawGroups = filteredGroups.filter((g) => g.id !== "guide");
  const clawEndpointCount = useMemo(
    () =>
      bundle.groups
        .filter((g) => g.id !== "guide")
        .reduce((acc, g) => acc + g.items.length, 0),
    [bundle.groups]
  );
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const showKbModule =
    !trimmedSearch || "知识库 knowledge kb 待补充".includes(trimmedSearch);
  const isClawModuleExpanded =
    trimmedSearch.length > 0 || (expandedModules.claw ?? true);
  const isKbModuleExpanded = Boolean(expandedModules.kb);

  // Section anchors for current doc (used in sticky top bar + Scroll-Spy)
  const docSections = useMemo(() => {
    if (activeDoc.kind === "guide") {
      return activeDoc.sections.map((s) => ({
        id: s.id,
        domId: `guide-${s.id}`,
        label: s.title,
      }));
    }
    const list: Array<{ id: string; domId: string; label: string }> = [
      { id: "headers", domId: "sec-headers", label: "请求头" },
    ];
    if (activeDoc.pathParams?.length) {
      list.push({ id: "path-params", domId: "sec-path-params", label: "路径参数" });
    }
    if (activeDoc.queryParams?.length) {
      list.push({ id: "query-params", domId: "sec-query-params", label: "查询参数" });
    }
    if (activeDoc.requestBody?.length) {
      list.push({ id: "request-body", domId: "sec-request-body", label: "请求参数" });
    }
    list.push({ id: "response", domId: "sec-response", label: "响应结构" });
    if (activeDoc.errorCodes.length) {
      list.push({ id: "errors", domId: "sec-errors", label: "错误码" });
    }
    return list;
  }, [activeDoc]);

  useEffect(() => {
    setActiveSectionId(docSections[0]?.id ?? "");
    const rootEl = rightPaneRef.current;
    if (!rootEl) return;

    const sectionEls = Array.from(
      rootEl.querySelectorAll<HTMLElement>("[data-doc-section]")
    );
    if (sectionEls.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible[0]) {
          const secId = visible[0].target.getAttribute("data-doc-section");
          if (secId) setActiveSectionId(secId);
        }
      },
      {
        root: rootEl,
        rootMargin: "-64px 0px -65% 0px",
        threshold: 0.05,
      }
    );

    sectionEls.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeDoc.id, docSections]);

  const scrollToSection = (domId: string, sectionId: string) => {
    setActiveSectionId(sectionId);
    const el = document.getElementById(domId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Prev / Next navigation
  const currentIdx = bundle.orderedIds.indexOf(activeDoc.id);
  const prevDoc =
    currentIdx > 0 ? bundle.items[bundle.orderedIds[currentIdx - 1]] : null;
  const nextDoc =
    currentIdx >= 0 && currentIdx < bundle.orderedIds.length - 1
      ? bundle.items[bundle.orderedIds[currentIdx + 1]]
      : null;

  const handleCopyMarkdown = async () => {
    try {
      const md = serializeDocToMarkdown(activeDoc);
      await navigator.clipboard.writeText(md);
      setCopiedMarkdown(true);
      toast.success("已复制当前文档为 Markdown");
      window.setTimeout(() => setCopiedMarkdown(false), 1500);
    } catch {
      toast.error("复制失败");
    }
  };

  const handleCopyEndpointUrl = async (endpoint: ApiEndpointDoc) => {
    try {
      const normalizedBase = baseUrl.trim().replace(/\/+$/, "") || bundle.baseUrlPlaceholder;
      await navigator.clipboard.writeText(
        `${normalizedBase}${endpoint.fullPath}`
      );
      setCopiedEndpoint(true);
      toast.success("已复制接口地址");
      window.setTimeout(() => setCopiedEndpoint(false), 1400);
    } catch {
      toast.error("复制失败");
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      {/* 独立文档站顶部导航 */}
      <header className="flex h-[56px] shrink-0 items-center justify-between gap-4 border-b border-[#dfe2eb] bg-white px-5">
        <div className="flex h-full min-w-0 items-center gap-5">
          <Link
            href="/claw-hub-next"
            className="flex shrink-0 items-center gap-2"
            title="返回 Agent Foundry 应用开发平台"
          >
            <img
              src="/icons/cecloud-ue-logo.svg"
              alt="中国电子云"
              className="h-[18px] w-[123px] shrink-0"
            />
            <span className="text-[16px] leading-[22px] font-normal text-[#0f131f]">|</span>
            <span className="text-[15px] leading-[22px] font-semibold whitespace-nowrap text-[#0f131f]">
              Agent Foundry 应用开发平台
            </span>
            <span className="rounded-[4px] bg-[#edf5ff] px-2 py-0.5 text-[12px] font-semibold text-[#184ff2]">
              API 文档
            </span>
          </Link>

          <nav className="flex h-full items-center gap-1" aria-label="API 协议切换">
            <button
              type="button"
              onClick={() => handleSwitchProtocol("claw-v1")}
              className={cn(
                "relative flex h-full items-center px-3 text-[14px] whitespace-nowrap transition-colors",
                protocol === "claw-v1"
                  ? "font-semibold text-[#0f131f]"
                  : "font-normal text-[#646c85] hover:text-[#0f131f]"
              )}
            >
              <span>Claw 原生 API (v1)</span>
              {protocol === "claw-v1" ? (
                <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-[#184ff2]" />
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchProtocol("openai-compat")}
              className={cn(
                "relative flex h-full items-center px-3 text-[14px] whitespace-nowrap transition-colors",
                protocol === "openai-compat"
                  ? "font-semibold text-[#0f131f]"
                  : "font-normal text-[#646c85] hover:text-[#0f131f]"
              )}
            >
              <span>OpenAI 兼容 (Responses)</span>
              {protocol === "openai-compat" ? (
                <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-[#184ff2]" />
              ) : null}
            </button>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="relative hidden w-[220px] lg:block xl:w-[260px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#646c85]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索接口、路径或关键词..."
              className="h-8 w-full rounded-[4px] border border-[#dfe2eb] bg-[#fafbfd] pr-12 pl-8 text-[13px] text-[#0f131f] placeholder:text-[#9ca3b8] outline-none transition-colors focus:border-[#184ff2] focus:bg-white"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="清空搜索"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[#646c85] hover:bg-[#f0f3fa] hover:text-[#0f131f]"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-[#dfe2eb] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#646c85]">
                ⌘K
              </kbd>
            )}
          </div>

          <Link
            href="/api-key"
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[#dfe2eb] bg-white px-3 text-[13px] font-medium text-[#292f42] transition-colors hover:border-[#c3c7d4] hover:bg-[#fafbfd]"
          >
            <KeyRound className="size-3.5 text-[#184ff2]" />
            <span>API Key 管理</span>
          </Link>

          <Link
            href="/claw-hub-next"
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] bg-[#184ff2] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#1340cc]"
          >
            <LayoutDashboard className="size-3.5" />
            <span>返回控制台</span>
            <ExternalLink className="size-3 opacity-80" />
          </Link>
        </div>
      </header>

      {/* 主体三栏全屏舒展区域 */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
      {/* 左侧独立分层导航 */}
      <aside className="flex h-full w-[280px] shrink-0 flex-col border-r border-[#dfe2eb] bg-[#fafbfd]">
        {/* 移动端搜索兜底 */}
        <div className="border-b border-[#ebeef5] p-3 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#646c85]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索接口、路径或关键词..."
              className="h-8 w-full rounded-[4px] border border-[#dfe2eb] bg-white pr-8 pl-8 text-[13px] text-[#0f131f] placeholder:text-[#9ca3b8] outline-none focus:border-[#184ff2]"
            />
          </div>
        </div>

        {/* 中间独立滚动分组树 */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3">
          {!guideGroup && clawGroups.length === 0 && !showKbModule ? (
            <div className="px-3 py-10 text-center text-[12px] text-[#646c85]">
              未找到匹配的接口或文档
            </div>
          ) : (
            <div className="space-y-3">
              {[guideGroup]
                .filter((g): g is NonNullable<typeof g> => Boolean(g))
                .map((group) => {
                  const isExpanded =
                    trimmedSearch.length > 0 ||
                    (expandedGroups[group.id] ?? true);

                  return (
                    <div key={group.id}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [group.id]: !(prev[group.id] ?? true),
                          }))
                        }
                        className="flex w-full items-center justify-between rounded-[4px] px-2 py-1 text-left text-[12px] font-semibold text-[#646c85] transition-colors hover:bg-[#f0f3fa] hover:text-[#0f131f]"
                      >
                        <span className="flex items-center gap-1">
                          {isExpanded ? (
                            <ChevronDown className="size-3.5 text-[#86909c]" />
                          ) : (
                            <ChevronRight className="size-3.5 text-[#86909c]" />
                          )}
                          <span>{group.title}</span>
                        </span>
                      </button>

                      {isExpanded ? (
                        <div className="mt-1 space-y-0.5 pl-1">
                          {group.items.map((item) => {
                            const isActive = activeDoc.id === item.id;
                            return (
                              <button
                                key={item.id}
                                ref={isActive ? activeNavRef : undefined}
                                type="button"
                                onClick={() => selectDoc(protocol, item.id)}
                                className={cn(
                                  "relative flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-[13px] leading-[18px] transition-colors",
                                  isActive
                                    ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                                    : "font-normal text-[#292f42] hover:bg-[#f0f3fa] hover:text-[#0f131f]"
                                )}
                              >
                                {isActive ? (
                                  <span className="absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-full bg-[#184ff2]" />
                                ) : null}
                                <FileText
                                  className={cn(
                                    "size-3.5 shrink-0",
                                    isActive ? "text-[#184ff2]" : "text-[#86909c]"
                                  )}
                                />
                                <span className="min-w-0 flex-1 truncate">
                                  {item.title}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}

              {(clawGroups.length > 0 || showKbModule) ? (
                <div
                  className={cn(
                    "space-y-2",
                    guideGroup ? "border-t border-[#ebeef5] pt-3" : ""
                  )}
                >
                  {clawGroups.length > 0 ? (
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedModules((prev) => ({
                            ...prev,
                            claw: !(prev.claw ?? true),
                          }))
                        }
                        className="flex w-full items-center justify-between rounded-[6px] px-2 py-1.5 text-left transition-colors hover:bg-[#f0f3fa]"
                      >
                        <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-[#0f131f]">
                          {isClawModuleExpanded ? (
                            <ChevronDown className="size-3.5 shrink-0 text-[#646c85]" />
                          ) : (
                            <ChevronRight className="size-3.5 shrink-0 text-[#646c85]" />
                          )}
                          <Bot className="size-3.5 shrink-0 text-[#184ff2]" />
                          <span className="truncate">Claw</span>
                        </span>
                        <span className="rounded bg-[#eef1f7] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#646c85]">
                          {clawEndpointCount}
                        </span>
                      </button>

                      {isClawModuleExpanded ? (
                        <div className="ml-2.5 mt-1.5 space-y-2.5 border-l border-[#e5e8f0] pl-2.5">
                          {clawGroups.map((group) => {
                            const isExpanded =
                              trimmedSearch.length > 0 ||
                              (expandedGroups[group.id] ?? true);

                            return (
                              <div key={group.id}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedGroups((prev) => ({
                                      ...prev,
                                      [group.id]: !(prev[group.id] ?? true),
                                    }))
                                  }
                                  className="flex w-full items-center justify-between rounded-[4px] px-1.5 py-1 text-left text-[12px] font-semibold text-[#646c85] transition-colors hover:bg-[#f0f3fa] hover:text-[#0f131f]"
                                >
                                  <span className="flex items-center gap-1">
                                    {isExpanded ? (
                                      <ChevronDown className="size-3.5 text-[#86909c]" />
                                    ) : (
                                      <ChevronRight className="size-3.5 text-[#86909c]" />
                                    )}
                                    <span>{group.title}</span>
                                  </span>
                                  {group.badge ? (
                                    <span className="rounded bg-[#eef1f7] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#646c85]">
                                      {group.badge}
                                    </span>
                                  ) : null}
                                </button>

                                {isExpanded ? (
                                  <div className="mt-1 space-y-0.5 pl-1">
                                    {group.items.map((item) => {
                                      const isActive = activeDoc.id === item.id;
                                      return (
                                        <button
                                          key={item.id}
                                          ref={isActive ? activeNavRef : undefined}
                                          type="button"
                                          onClick={() => selectDoc(protocol, item.id)}
                                          className={cn(
                                            "relative flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-[13px] leading-[18px] transition-colors",
                                            isActive
                                              ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                                              : "font-normal text-[#292f42] hover:bg-[#f0f3fa] hover:text-[#0f131f]"
                                          )}
                                        >
                                          {isActive ? (
                                            <span className="absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-full bg-[#184ff2]" />
                                          ) : null}

                                          {item.method ? (
                                            <MethodBadge method={item.method} />
                                          ) : null}

                                          <div className="min-w-0 flex-1">
                                            <div className="truncate">
                                              {item.shortLabel ?? item.title}
                                            </div>
                                            {item.shortLabel &&
                                            item.shortLabel !== item.title ? (
                                              <div className="truncate text-[11px] text-[#646c85]">
                                                {item.title}
                                              </div>
                                            ) : null}
                                          </div>

                                          {item.isStreaming ? (
                                            <span
                                              title="支持 SSE 流式输出"
                                              className="shrink-0 rounded bg-[#eefaf3] px-1 py-0.5 font-mono text-[9px] font-semibold text-[#009a29]"
                                            >
                                              SSE
                                            </span>
                                          ) : null}
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {showKbModule ? (
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedModules((prev) => ({
                            ...prev,
                            kb: !prev.kb,
                          }))
                        }
                        className="flex w-full items-center justify-between rounded-[6px] px-2 py-1.5 text-left transition-colors hover:bg-[#f0f3fa]"
                      >
                        <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-[#4e5969]">
                          {isKbModuleExpanded ? (
                            <ChevronDown className="size-3.5 shrink-0 text-[#86909c]" />
                          ) : (
                            <ChevronRight className="size-3.5 shrink-0 text-[#86909c]" />
                          )}
                          <Database className="size-3.5 shrink-0 text-[#86909c]" />
                          <span className="truncate">知识库</span>
                        </span>
                        <span className="shrink-0 rounded bg-[#f2f3f5] px-1.5 py-0.5 text-[10px] font-medium text-[#86909c]">
                          待补充
                        </span>
                      </button>

                      {isKbModuleExpanded ? (
                        <div className="ml-2.5 mt-1.5 border-l border-[#e5e8f0] pl-3 py-1.5 text-[12px] leading-5 text-[#86909c]">
                          接口文档整理中，待补充（将涵盖知识库管理、文档上传解析与检索命中接口）。
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* 底部常驻状态与 Key 管理跳转 */}
        <div className="border-t border-[#ebeef5] bg-[#fafbfd] px-3 py-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#646c85]">
            <span>{bundle.version}</span>
            <Link
              href="/api-key"
              className="inline-flex items-center gap-1 font-medium text-[#184ff2] hover:underline"
            >
              <KeyRound className="size-3" />
              <span>管理 API Key</span>
            </Link>
          </div>
        </div>
      </aside>

      {/* 右侧主滚动容器 */}
      <div
        ref={rightPaneRef}
        className="relative flex-1 min-w-0 overflow-y-auto bg-white"
      >
        {/* 顶部常驻面包屑与页内章节 Anchor Bar */}
        <div className="sticky top-0 z-20 flex h-[48px] items-center justify-between gap-3 border-b border-[#ebeef5] bg-white/95 px-6 backdrop-blur">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#646c85]">
              <BookOpenText className="size-3.5 shrink-0 text-[#184ff2]" />
              <span className="shrink-0">{bundle.shortLabel}</span>
              <span className="shrink-0">/</span>
              {activeDoc.kind === "endpoint" ? (
                <>
                  <span className="hidden shrink-0 md:inline">Claw</span>
                  <span className="hidden shrink-0 md:inline">/</span>
                </>
              ) : null}
              <span className="hidden shrink-0 sm:inline">{activeDoc.groupTitle}</span>
              <span className="hidden shrink-0 sm:inline">/</span>
              <span className="truncate font-medium text-[#0f131f]">
                {activeDoc.kind === "endpoint"
                  ? activeDoc.actionName
                  : activeDoc.title}
              </span>
            </div>

            {docSections.length > 0 ? (
              <div className="hidden shrink-0 items-center gap-1 border-l border-[#ebeef5] pl-3 lg:flex">
                {docSections.map((sec) => {
                  const isSecActive = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => scrollToSection(sec.domId, sec.id)}
                      className={cn(
                        "rounded-[4px] px-2 py-1 text-[12px] whitespace-nowrap transition-colors",
                        isSecActive
                          ? "bg-[#edf5ff] font-medium text-[#184ff2]"
                          : "text-[#646c85] hover:bg-[#f5f7fc] hover:text-[#0f131f]"
                      )}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyMarkdown()}
              className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[#dfe2eb] bg-white px-2.5 text-[12px] font-medium text-[#292f42] transition-colors hover:border-[#c3c7d4] hover:bg-[#fafbfd]"
            >
              {copiedMarkdown ? (
                <Check className="size-3.5 text-[#0cbf92]" />
              ) : (
                <Copy className="size-3.5 text-[#646c85]" />
              )}
              <span>{copiedMarkdown ? "已复制 MD" : "复制 Markdown"}</span>
            </button>

            {activeDoc.kind === "endpoint" ? (
              <button
                type="button"
                onClick={() =>
                  setCodePanelMode((prev) =>
                    prev === "try-it" ? "examples" : "try-it"
                  )
                }
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-[4px] px-2.5 text-[12px] font-medium transition-colors",
                  codePanelMode === "try-it"
                    ? "bg-[#edf5ff] text-[#184ff2]"
                    : "bg-[#184ff2] text-white hover:bg-[#1340cc]"
                )}
              >
                <Terminal className="size-3.5" />
                <span>{codePanelMode === "try-it" ? "返回示例" : "在线调试"}</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* 正文内容区域 */}
        <div className="mx-auto max-w-[1440px] px-8 py-8">
          {activeDoc.kind === "guide" ? (
            <ApiGuideRenderer
              guide={activeDoc}
              onSelectDoc={(docId) => selectDoc(protocol, docId)}
            />
          ) : (
            <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_440px] 2xl:grid-cols-[minmax(0,1fr)_520px]">
              {/* 左栏：接口说明 + 请求头 + 递归参数树 + 响应树 + 错误码 */}
              <div className="min-w-0 space-y-8 pb-10">
                <header className="space-y-4 border-b border-[#ebeef5] pb-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[4px] bg-[#edf5ff] px-2 py-0.5 text-[12px] font-medium text-[#184ff2]">
                      {activeDoc.groupTitle}
                    </span>
                    {activeDoc.badge ? (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#d4e2fc] bg-[#f4f8ff] px-2 py-0.5 text-[12px] font-medium text-[#184ff2]">
                        <Sparkles className="size-3" />
                        {activeDoc.badge}
                      </span>
                    ) : null}
                    {activeDoc.isStreaming ? (
                      <span className="rounded-[4px] bg-[#e8ffea] px-2 py-0.5 text-[12px] font-medium text-[#009a29]">
                        支持 SSE 流式输出
                      </span>
                    ) : null}
                    {activeDoc.isMultipart ? (
                      <span className="rounded-[4px] bg-[#fff7e6] px-2 py-0.5 text-[12px] font-medium text-[#b25e09]">
                        multipart/form-data
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <h1 className="text-[26px] font-semibold tracking-tight text-[#0f131f]">
                      {activeDoc.title}
                    </h1>
                    <p className="mt-2 text-[14px] leading-[24px] text-[#4e5969]">
                      {activeDoc.description}
                    </p>
                  </div>

                  {/* Endpoint URL Pill */}
                  <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#dfe2eb] bg-[#fafbfd] px-3 py-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                      <MethodBadge method={activeDoc.method} />
                      <code
                        className="min-w-0 truncate font-mono text-[12px] text-[#0f131f]"
                        title={`${baseUrl.trim().replace(/\/+$/, "") || bundle.baseUrlPlaceholder}${activeDoc.fullPath}`}
                      >
                        <span className="text-[#86909c]">
                          {baseUrl.trim().replace(/\/+$/, "") || bundle.baseUrlPlaceholder}
                        </span>
                        <span className="font-semibold">{activeDoc.fullPath}</span>
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyEndpointUrl(activeDoc)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#dfe2eb] bg-white px-2 py-1 text-[11px] font-medium text-[#292f42] hover:border-[#184ff2] hover:text-[#184ff2]"
                    >
                      {copiedEndpoint ? (
                        <Check className="size-3 text-[#0cbf92]" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      <span>{copiedEndpoint ? "已复制" : "复制路径"}</span>
                    </button>
                  </div>
                </header>

                {/* Headers */}
                <section
                  id="sec-headers"
                  data-doc-section="headers"
                  className="scroll-mt-[64px] space-y-3"
                >
                  <h2 className="text-[16px] font-semibold text-[#0f131f]">
                    请求头（Headers）
                  </h2>
                  <ApiParamTree fields={activeDoc.headers} />
                </section>

                {/* Path Params */}
                {activeDoc.pathParams?.length ? (
                  <section
                    id="sec-path-params"
                    data-doc-section="path-params"
                    className="scroll-mt-[64px] space-y-3"
                  >
                    <h2 className="text-[16px] font-semibold text-[#0f131f]">
                      路径参数（Path Parameters）
                    </h2>
                    <ApiParamTree fields={activeDoc.pathParams} />
                  </section>
                ) : null}

                {/* Query Params */}
                {activeDoc.queryParams?.length ? (
                  <section
                    id="sec-query-params"
                    data-doc-section="query-params"
                    className="scroll-mt-[64px] space-y-3"
                  >
                    <h2 className="text-[16px] font-semibold text-[#0f131f]">
                      查询参数（Query Parameters）
                    </h2>
                    <ApiParamTree fields={activeDoc.queryParams} />
                  </section>
                ) : null}

                {/* Request Body */}
                {activeDoc.requestBody?.length ? (
                  <section
                    id="sec-request-body"
                    data-doc-section="request-body"
                    className="scroll-mt-[64px] space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-[16px] font-semibold text-[#0f131f]">
                        请求参数（{activeDoc.isMultipart ? "Form Data" : "Body JSON"}）
                      </h2>
                      <span className="text-[11px] text-[#646c85]">
                        点击字段名可复制完整路径
                      </span>
                    </div>
                    <ApiParamTree fields={activeDoc.requestBody} />
                  </section>
                ) : null}

                {/* Response Fields */}
                <section
                  id="sec-response"
                  data-doc-section="response"
                  className="scroll-mt-[64px] space-y-3"
                >
                  <h2 className="text-[16px] font-semibold text-[#0f131f]">
                    响应字段（Response）
                  </h2>
                  <ApiParamTree fields={activeDoc.responseFields} />
                </section>

                {activeDoc.notes?.length ? (
                  <div className="space-y-3">
                    {activeDoc.notes.map((note) => (
                      <div
                        key={note.title}
                        className={cn(
                          "flex items-start gap-3 rounded-[8px] border p-3.5 text-[13px] leading-[21px]",
                          note.tone === "warning"
                            ? "border-amber-200 bg-amber-50/70 text-amber-950"
                            : note.tone === "tip"
                              ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                              : "border-[#d4e2fc] bg-[#f4f8ff] text-[#1e3a8a]"
                        )}
                      >
                        {note.tone === "warning" ? (
                          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
                        ) : note.tone === "tip" ? (
                          <Lightbulb className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Info className="mt-0.5 size-4 shrink-0 text-[#184ff2]" />
                        )}
                        <div>
                          <div className="font-semibold">{note.title}</div>
                          <div className="mt-0.5 opacity-90">{note.content}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Error Codes */}
                {activeDoc.errorCodes.length ? (
                  <section
                    id="sec-errors"
                    data-doc-section="errors"
                    className="scroll-mt-[64px] space-y-3"
                  >
                    <h2 className="text-[16px] font-semibold text-[#0f131f]">
                      常见错误码（Errors）
                    </h2>
                    <div className="overflow-hidden rounded-[8px] border border-[#ebeef5]">
                      <table className="w-full border-collapse text-left text-[13px]">
                        <thead className="bg-[#fafbfd]">
                          <tr className="border-b border-[#ebeef5]">
                            <th className="w-24 px-4 py-2.5 font-semibold text-[#0f131f]">
                              HTTP
                            </th>
                            <th className="w-48 px-4 py-2.5 font-semibold text-[#0f131f]">
                              错误码
                            </th>
                            <th className="px-4 py-2.5 font-semibold text-[#0f131f]">
                              触发场景
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ebeef5] bg-white">
                          {activeDoc.errorCodes.map((err) => (
                            <tr key={`${err.httpStatus}-${err.code}`}>
                              <td className="px-4 py-2.5 font-mono text-[12px] font-semibold text-[#b25e09]">
                                {err.httpStatus}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[12px] font-medium text-[#0f131f]">
                                {err.code}
                              </td>
                              <td className="px-4 py-2.5 text-[#4e5969]">
                                {err.scenario}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ) : null}
              </div>

              {/* 右栏：常驻吸顶的代码示例与在线调试面板 */}
              <ApiCodePanel
                endpoint={activeDoc}
                language={language}
                onLanguageChange={handleLanguageChange}
                baseUrl={baseUrl.trim().replace(/\/+$/, "") || bundle.baseUrlPlaceholder}
                onBaseUrlChange={setBaseUrl}
                mode={codePanelMode}
                onModeChange={setCodePanelMode}
              />
            </div>
          )}

          {/* 底部 上一篇 / 下一篇 丝滑导航 */}
          <div className="mt-10 grid gap-4 border-t border-[#ebeef5] pt-6 sm:grid-cols-2">
            {prevDoc ? (
              <button
                type="button"
                onClick={() => selectDoc(protocol, prevDoc.id)}
                className="group flex flex-col items-start rounded-[8px] border border-[#ebeef5] bg-white p-4 text-left transition-colors hover:border-[#184ff2] hover:bg-[#fafbfd]"
              >
                <span className="inline-flex items-center gap-1 text-[12px] text-[#646c85]">
                  <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                  <span>上一篇</span>
                </span>
                <span className="mt-1 text-[14px] font-semibold text-[#0f131f] group-hover:text-[#184ff2]">
                  {prevDoc.kind === "endpoint"
                    ? `${prevDoc.actionName} · ${prevDoc.title}`
                    : prevDoc.title}
                </span>
              </button>
            ) : (
              <div />
            )}

            {nextDoc ? (
              <button
                type="button"
                onClick={() => selectDoc(protocol, nextDoc.id)}
                className="group flex flex-col items-end rounded-[8px] border border-[#ebeef5] bg-white p-4 text-right transition-colors hover:border-[#184ff2] hover:bg-[#fafbfd]"
              >
                <span className="inline-flex items-center gap-1 text-[12px] text-[#646c85]">
                  <span>下一篇</span>
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1 text-[14px] font-semibold text-[#0f131f] group-hover:text-[#184ff2]">
                  {nextDoc.kind === "endpoint"
                    ? `${nextDoc.actionName} · ${nextDoc.title}`
                    : nextDoc.title}
                </span>
              </button>
            ) : (
              <div />
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
