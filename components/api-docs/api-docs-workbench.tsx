"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  Info,
  KeyRound,
  Lightbulb,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  AF_VERSION,
  ALL_DOC_ITEMS,
  DEFAULT_DOC_ID,
  SHOW_TOP_NAV,
  SITE_TABS,
  locateDoc,
  serializeDocToMarkdown,
} from "@/lib/api-docs";
import { EXAMPLE_HOST } from "@/lib/api-docs/example-values";
import { LLMS_FULL_PATH, LLMS_INDEX_PATH } from "@/lib/api-docs/llms";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { HttpMethod, SiteNavSection, SiteTabId } from "@/lib/api-docs/types";
import { ApiCodePanel, type CodeLanguage } from "./api-code-panel";
import { ApiGuideRenderer } from "./api-guide-renderer";
import { ApiParamTree } from "./api-param-tree";
import { cn } from "@/lib/utils";

const STORAGE_LANG_KEY = "nexus_api_docs_code_lang";
const API_KEY_PAGE = "/api-key";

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

function filterSections(sections: SiteNavSection[], q: string): SiteNavSection[] {
  if (!q) return sections;
  return sections
    .map((section) => ({
      ...section,
      groups: section.groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => {
            const doc = ALL_DOC_ITEMS[item.id];
            const haystack = [
              item.title,
              item.shortLabel ?? "",
              doc?.summary ?? "",
              doc?.kind === "endpoint" ? `${doc.path} ${doc.actionName}` : "",
              section.title,
              group.title,
            ]
              .join(" ")
              .toLowerCase();
            return haystack.includes(q);
          }),
        }))
        .filter((group) => group.items.length > 0),
    }))
    .filter((section) => section.groups.length > 0);
}

export function ApiDocsWorkbench() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialDocParam = searchParams.get("doc") ?? "";

  const [activeDocId, setActiveDocId] = useState<string>(() =>
    initialDocParam && ALL_DOC_ITEMS[initialDocParam] ? initialDocParam : DEFAULT_DOC_ID
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [language, setLanguage] = useState<CodeLanguage>("curl");
  const [activeSectionId, setActiveSectionId] = useState<string>("");
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const rightPaneRef = useRef<HTMLDivElement>(null);
  const activeNavRef = useRef<HTMLButtonElement>(null);

  const activeDoc = ALL_DOC_ITEMS[activeDocId] ?? ALL_DOC_ITEMS[DEFAULT_DOC_ID];
  const location = locateDoc(activeDoc.id);
  const activeTabId: SiteTabId = location?.tab.id ?? "docs";
  const activeTab = SITE_TABS[activeTabId];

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

  /** 支持 "docId#章节" 形式，跳到合并文档中的某一节 */
  const selectDoc = useCallback(
    (target: string) => {
      const [nextDocId, anchor] = target.split("#");
      if (!ALL_DOC_ITEMS[nextDocId]) return;
      setActiveDocId(nextDocId);
      const params = new URLSearchParams();
      params.set("doc", nextDocId);
      router.replace(`/api-docs?${params.toString()}${anchor ? `#${anchor}` : ""}`, { scroll: false });
      if (anchor) {
        window.setTimeout(() => {
          document.getElementById(`guide-${anchor}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      } else {
        rightPaneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [router]
  );

  // 首次打开带 #章节 的链接时定位
  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (anchor) {
      window.setTimeout(() => {
        document.getElementById(`guide-${anchor}`)?.scrollIntoView({ block: "start" });
      }, 150);
    }
  }, []);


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

  useEffect(() => {
    activeNavRef.current?.scrollIntoView({ block: "nearest" });
  }, [activeDocId]);

  const trimmedSearch = searchQuery.trim().toLowerCase();

  /** 无搜索时只展示当前顶导的目录；有搜索时两个顶导一起搜 */
  const navBlocks = useMemo(() => {
    if (!trimmedSearch) {
      return [{ tabId: activeTab.id, tabLabel: "", sections: activeTab.sections }];
    }
    return (Object.values(SITE_TABS))
      .map((tab) => ({
        tabId: tab.id,
        tabLabel: SHOW_TOP_NAV ? tab.label : "",
        sections: filterSections(tab.sections, trimmedSearch),
      }))
      .filter((block) => block.sections.length > 0);
  }, [activeTab, trimmedSearch]);

  const docSections = useMemo(() => {
    if (activeDoc.kind === "guide") {
      return activeDoc.sections.map((s) => ({
        id: s.id,
        domId: `guide-${s.id}`,
        label: s.title,
        level: s.level ?? 2,
      }));
    }
    const list: Array<{ id: string; domId: string; label: string; level?: number }> = [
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

    const sectionEls = Array.from(rootEl.querySelectorAll<HTMLElement>("[data-doc-section]"));
    if (sectionEls.length === 0) return;

    // 滚动高亮：取最后一个越过顶部阅读线的章节；滚到底时高亮最后一节
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = rootEl.getBoundingClientRect().top + 96;
      let current = sectionEls[0];
      for (const el of sectionEls) {
        if (el.getBoundingClientRect().top <= line) current = el;
      }
      if (rootEl.scrollTop + rootEl.clientHeight >= rootEl.scrollHeight - 4) {
        current = sectionEls[sectionEls.length - 1];
      }
      const secId = current?.getAttribute("data-doc-section");
      if (secId) setActiveSectionId(secId);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    rootEl.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      rootEl.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [activeDoc.id, docSections]);

  const scrollToSection = (domId: string, sectionId: string) => {
    setActiveSectionId(sectionId);
    document.getElementById(domId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const currentIdx = activeTab.orderedIds.indexOf(activeDoc.id);
  const prevDoc = currentIdx > 0 ? ALL_DOC_ITEMS[activeTab.orderedIds[currentIdx - 1]] : null;
  const nextDoc =
    currentIdx >= 0 && currentIdx < activeTab.orderedIds.length - 1
      ? ALL_DOC_ITEMS[activeTab.orderedIds[currentIdx + 1]]
      : null;

  const breadcrumb = [
    SHOW_TOP_NAV ? activeTab.label : null,
    location?.section.title,
    location?.group.title || null,
    activeDoc.kind === "endpoint" ? activeDoc.actionName : activeDoc.title,
  ].filter((part, idx, arr): part is string => Boolean(part) && arr.indexOf(part) === idx);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(serializeDocToMarkdown(activeDoc));
      setCopiedMarkdown(true);
      toast.success("已复制本页 Markdown");
      window.setTimeout(() => setCopiedMarkdown(false), 1500);
    } catch {
      toast.error("复制失败");
    }
  };


  const renderNavItem = (item: SiteNavSection["groups"][number]["items"][number], dense?: boolean) => {
    const isActive = activeDoc.id === item.id;
    return (
      <button
        key={item.id}
        ref={isActive ? activeNavRef : undefined}
        type="button"
        onClick={() => selectDoc(item.id)}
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
        ) : dense ? null : (
          <FileText className={cn("size-3.5 shrink-0", isActive ? "text-[#184ff2]" : "text-[#86909c]")} />
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate">{item.shortLabel ?? item.title}</div>
          {item.shortLabel && item.shortLabel !== item.title ? (
            <div className="truncate text-[11px] text-[#646c85]">{item.title}</div>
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
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      {/* 顶栏 */}
      <header className="flex h-[56px] shrink-0 items-center justify-between gap-4 border-b border-[#dfe2eb] bg-white px-5">
        <div className="flex h-full min-w-0 items-center gap-6">
          <button
            type="button"
            onClick={() => selectDoc(DEFAULT_DOC_ID)}
            className="flex shrink-0 items-center gap-2"
            title="开发者资源首页"
          >
            <img src="/icons/cecloud-ue-logo.svg" alt="中国电子云" className="h-[18px] w-[123px] shrink-0" />
            <span className="text-[16px] leading-[22px] font-normal text-[#0f131f]">|</span>
            <span className="text-[15px] leading-[22px] font-semibold whitespace-nowrap text-[#0f131f]">
              Agent Foundry 应用开发平台
            </span>
            <span className="rounded-[4px] bg-[#edf5ff] px-2 py-0.5 text-[12px] font-semibold text-[#184ff2]">
              开发者资源
            </span>
          </button>

          {SHOW_TOP_NAV ? (
          <nav className="flex h-full items-center gap-1" aria-label="文档栏目">
            {(Object.values(SITE_TABS)).map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (!isActive) selectDoc(tab.orderedIds[0]);
                  }}
                  className={cn(
                    "relative flex h-full items-center px-3 text-[14px] whitespace-nowrap transition-colors",
                    isActive ? "font-semibold text-[#0f131f]" : "font-normal text-[#646c85] hover:text-[#0f131f]"
                  )}
                >
                  <span>{tab.label}</span>
                  {isActive ? (
                    <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-[#184ff2]" />
                  ) : null}
                </button>
              );
            })}
          </nav>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="relative hidden w-[220px] lg:block xl:w-[260px]">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#646c85]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索文档、接口..."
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

          <a
            href={API_KEY_PAGE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[#dfe2eb] bg-white px-3 text-[13px] font-medium text-[#292f42] transition-colors hover:border-[#c3c7d4] hover:bg-[#fafbfd]"
          >
            <KeyRound className="size-3.5 text-[#184ff2]" />
            <span>API Key 管理</span>
            <ExternalLink className="size-3 text-[#86909c]" />
          </a>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* 左导 */}
        <aside className="flex h-full w-[280px] shrink-0 flex-col border-r border-[#dfe2eb] bg-[#fafbfd]">
          <div className="border-b border-[#ebeef5] p-3 lg:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[#646c85]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索文档、接口..."
                className="h-8 w-full rounded-[4px] border border-[#dfe2eb] bg-white pr-8 pl-8 text-[13px] text-[#0f131f] placeholder:text-[#9ca3b8] outline-none focus:border-[#184ff2]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2.5 py-3">
            {navBlocks.length === 0 ? (
              <div className="px-3 py-10 text-center text-[12px] text-[#646c85]">未找到匹配的文档或接口</div>
            ) : (
              <div className="space-y-4">
                {navBlocks.map((block) => (
                  <div key={block.tabId} className="space-y-3">
                    {block.tabLabel ? (
                      <div className="px-2 text-[11px] font-semibold tracking-wide text-[#86909c]">
                        {block.tabLabel}
                      </div>
                    ) : null}
                    {block.sections.map((section, sectionIdx) => {
                      const key = `${block.tabId}:${section.id}`;
                      const startsApiZone =
                        section.zone === "api" && block.sections[sectionIdx - 1]?.zone !== "api";
                      const divider = startsApiZone ? (
                        <div className="mt-5 mb-3 flex items-center gap-2 px-1">
                          <span className="text-[11px] font-semibold tracking-wider text-[#86909c]">API 参考</span>
                          <span className="h-px flex-1 bg-[#d5d9e3]" />
                        </div>
                      ) : null;
                      const isOpen = Boolean(trimmedSearch) || !collapsed[key];

                      if (!section.isModule) {
                        return (
                          <div key={key}>
                            {divider}
                            <div className="px-2 py-1 text-[12px] font-semibold text-[#646c85]">{section.title}</div>
                            <div className="mt-1 space-y-0.5 pl-1">
                              {section.groups.flatMap((g) => g.items).map((item) => renderNavItem(item))}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={key}
                          className={cn(sectionIdx > 0 && !startsApiZone && "border-t border-[#ebeef5] pt-3")}
                        >
                          {divider}
                          <button
                            type="button"
                            onClick={() => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }))}
                            className="flex w-full items-center gap-1.5 rounded-[6px] px-2 py-1.5 text-left text-[13px] font-semibold text-[#0f131f] transition-colors hover:bg-[#f0f3fa]"
                          >
                            {isOpen ? (
                              <ChevronDown className="size-3.5 shrink-0 text-[#646c85]" />
                            ) : (
                              <ChevronRight className="size-3.5 shrink-0 text-[#646c85]" />
                            )}
                            <Bot className="size-3.5 shrink-0 text-[#184ff2]" />
                            <span className="truncate">{section.title}</span>
                          </button>

                          {isOpen ? (
                            <div className="mt-1.5 ml-2.5 space-y-2.5 border-l border-[#e5e8f0] pl-2.5">
                              {section.groups.map((group) => (
                                <div key={group.id}>
                                  {group.title ? (
                                    <div className="px-1.5 py-1 text-[12px] font-semibold text-[#646c85]">
                                      {group.title}
                                    </div>
                                  ) : null}
                                  <div className="mt-0.5 space-y-0.5 pl-1">
                                    {group.items.map((item) => renderNavItem(item, true))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#ebeef5] bg-[#fafbfd] px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px] text-[#646c85]">
              <span>AF 版本 {AF_VERSION}</span>
              <AiAssistantEntry />
            </div>
          </div>
        </aside>

        {/* 正文 */}
        <div ref={rightPaneRef} className="relative min-w-0 flex-1 overflow-y-auto bg-white">
          <div className="sticky top-0 z-20 flex h-[48px] items-center justify-between gap-3 border-b border-[#ebeef5] bg-white/95 px-6 backdrop-blur">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-[#646c85]">
                {breadcrumb.map((part, idx) => (
                  <span key={`${part}-${idx}`} className="flex min-w-0 items-center gap-1.5">
                    {idx > 0 ? <span className="shrink-0">/</span> : null}
                    <span
                      className={cn(
                        idx === breadcrumb.length - 1 ? "truncate font-medium text-[#0f131f]" : "hidden shrink-0 sm:inline"
                      )}
                    >
                      {part}
                    </span>
                  </span>
                ))}
              </div>

            </div>

            <button
              type="button"
              onClick={() => void handleCopyMarkdown()}
              className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-[4px] border border-[#dfe2eb] bg-white px-2.5 text-[12px] font-medium text-[#292f42] transition-colors hover:border-[#c3c7d4] hover:bg-[#fafbfd]"
            >
              {copiedMarkdown ? <Check className="size-3.5 text-[#0cbf92]" /> : <Copy className="size-3.5 text-[#646c85]" />}
              <span>{copiedMarkdown ? "已复制" : "复制本页 Markdown"}</span>
            </button>
          </div>

          <div className="mx-auto max-w-[1440px] px-8 py-8">

            {activeDoc.kind === "guide" ? (
              <div className="flex justify-center gap-10">
                <div className="min-w-0 max-w-[920px] flex-1">
                  <ApiGuideRenderer guide={activeDoc} onSelectDoc={selectDoc} />
                </div>
                {docSections.length > 1 ? (
                  <nav aria-label="本页目录" className="hidden w-[220px] shrink-0 xl:block">
                    <div className="sticky top-[72px] max-h-[calc(100vh-160px)] overflow-y-auto">
                      <div className="mb-2 text-[12px] font-semibold text-[#0f131f]">本页目录</div>
                      <ul className="relative border-l border-[#e5e8f0]">
                        {docSections.map((sec) => {
                          const isSecActive = activeSectionId === sec.id;
                          return (
                            <li key={sec.id}>
                              <button
                                type="button"
                                onClick={() => scrollToSection(sec.domId, sec.id)}
                                className={cn(
                                  "-ml-px block w-full border-l-2 py-1 text-left text-[12.5px] leading-[18px] transition-colors duration-200",
                                  sec.level === 3 ? "pl-6" : "pl-3",
                                  isSecActive
                                    ? "border-[#184ff2] font-medium text-[#184ff2]"
                                    : "border-transparent text-[#646c85] hover:text-[#0f131f]"
                                )}
                              >
                                {sec.label}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </nav>
                ) : null}
              </div>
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
                        title={`${EXAMPLE_HOST}${activeDoc.fullPath}`}
                      >
                        <span className="text-[#86909c]">
                          {EXAMPLE_HOST}
                        </span>
                        <span className="font-semibold">{activeDoc.fullPath}</span>
                      </code>
                    </div>
                  </div>
                </header>

                {/* Headers */}
                <section
                  id="sec-headers"
                  data-doc-section="headers"
                  className="scroll-mt-[64px] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-semibold text-[#0f131f]">
                      请求头（Headers）
                    </h2>
                    <button
                      type="button"
                      onClick={() => selectDoc("conventions#headers")}
                      className="text-[12px] text-[#184ff2] hover:underline"
                    >
                      公共请求头说明
                    </button>
                  </div>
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

              <ApiCodePanel
                endpoint={activeDoc}
                language={language}
                onLanguageChange={handleLanguageChange}
              />
              </div>
            )}

            <div className="mt-10 grid gap-4 border-t border-[#ebeef5] pt-6 sm:grid-cols-2">
              {prevDoc ? (
                <button
                  type="button"
                  onClick={() => selectDoc(prevDoc.id)}
                  className="group flex flex-col items-start rounded-[8px] border border-[#ebeef5] bg-white p-4 text-left transition-colors hover:border-[#184ff2] hover:bg-[#fafbfd]"
                >
                  <span className="inline-flex items-center gap-1 text-[12px] text-[#646c85]">
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                    <span>上一篇</span>
                  </span>
                  <span className="mt-1 text-[14px] font-semibold text-[#0f131f] group-hover:text-[#184ff2]">
                    {prevDoc.kind === "endpoint" ? `${prevDoc.actionName} · ${prevDoc.title}` : prevDoc.title}
                  </span>
                </button>
              ) : (
                <div />
              )}
              {nextDoc ? (
                <button
                  type="button"
                  onClick={() => selectDoc(nextDoc.id)}
                  className="group flex flex-col items-end rounded-[8px] border border-[#ebeef5] bg-white p-4 text-right transition-colors hover:border-[#184ff2] hover:bg-[#fafbfd]"
                >
                  <span className="inline-flex items-center gap-1 text-[12px] text-[#646c85]">
                    <span>下一篇</span>
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 text-[14px] font-semibold text-[#0f131f] group-hover:text-[#184ff2]">
                    {nextDoc.kind === "endpoint" ? `${nextDoc.actionName} · ${nextDoc.title}` : nextDoc.title}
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

/** 左导底部「给 AI 编码助手」：把整站纯文本地址交给开发者的编码 Agent */
function AiAssistantEntry() {
  const [copied, setCopied] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const fullUrl = `${origin}${LLMS_FULL_PATH}`;
  const indexUrl = `${origin}${LLMS_INDEX_PATH}`;
  const prompt = `先完整阅读 ${fullUrl} 里的 Agent Foundry Claw API 文档，再按文档帮我写接入代码。示例里的服务地址和 YOUR_API_KEY 都要换成我的配置，Key 从环境变量读取。`;

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("复制失败，请手动复制");
    }
  };

  const rows = [
    { key: "full", label: "完整文档（单文件）", value: fullUrl, href: LLMS_FULL_PATH },
    { key: "index", label: "文档索引（按页链接）", value: indexUrl, href: LLMS_INDEX_PATH },
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[12px] text-[#2a62ff] hover:bg-[#eef3ff]"
        >
          <Bot className="size-3.5" />
          <span>给 AI 编码助手</span>
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" align="start" sideOffset={8} className="w-[380px] border-[#dfe2eb] bg-white p-4 text-[#1f2329]">
        <div className="text-[14px] font-semibold">给 AI 编码助手</div>
        <p className="mt-1 text-[12px] leading-5 text-[#646c85]">
          把下面的地址交给 Cursor、Claude Code 等编码助手，它能读到全部文档与接口的纯文本版本。
        </p>
        <div className="mt-3 space-y-2">
          {rows.map((row) => (
            <div key={row.key} className="rounded-[8px] border border-[#ebeef5] bg-[#fafbfd] px-3 py-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium">{row.label}</span>
                <div className="flex items-center gap-2">
                  <a
                    href={row.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[12px] text-[#646c85] hover:text-[#2a62ff]"
                    title="新标签页打开"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void copy(row.key, row.value)}
                    className="text-[12px] text-[#2a62ff]"
                  >
                    {copied === row.key ? "已复制" : "复制"}
                  </button>
                </div>
              </div>
              <div className="mt-1 truncate font-mono text-[11px] text-[#646c85]">{row.value}</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[12px] font-medium">可直接发给编码助手的话</span>
          <button type="button" onClick={() => void copy("prompt", prompt)} className="text-[12px] text-[#2a62ff]">
            {copied === "prompt" ? "已复制" : "复制"}
          </button>
        </div>
        <p className="mt-1 rounded-[8px] bg-[#f5f7fa] px-3 py-2 text-[12px] leading-5 text-[#4e5969]">{prompt}</p>
        <p className="mt-2 text-[11px] text-[#8f959e]">只需要某一页时，用页面右上角的「复制本页 Markdown」；索引里也列出了每页的 .md 地址。</p>
      </PopoverContent>
    </Popover>
  );
}
