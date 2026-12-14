"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plug, Puzzle, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ServiceLogo } from "@/components/external-services/service-logo";
import { EXTERNAL_SERVICE_CATALOG, type ExternalServiceDefinition } from "@/lib/external-services-demo";
import { cn } from "@/lib/utils";

type PublishedComponent = {
  id: string; name: string; publisher: string; description: string;
  tags: string[]; type: "mcp" | "plugin"; myOrganization?: boolean;
};
type PlazaItem = { kind: "published"; component: PublishedComponent } | { kind: "third_party"; service: ExternalServiceDefinition };
type SourceFilter = "all" | "mine" | "third_party";
type TypeFilter = "all" | "mcp" | "plugin";

const PUBLISHED_COMPONENTS: PublishedComponent[] = [
  { id: "project-management", name: "项目管理系统", publisher: "@个人发布", description: "园区数据中台建设项目的任务、里程碑、验收、风险、工时及设备上报数据查询", tags: ["流程自动化", "企业服务"], type: "mcp", myOrganization: true },
  { id: "lys123", name: "lys123", publisher: "@个人发布", description: "", tags: ["办公人事", "产品设计"], type: "mcp" },
  { id: "victoriatraces", name: "victoriatraces", publisher: "@个人发布", description: "victoria traces", tags: ["软件开发"], type: "mcp", myOrganization: true },
  { id: "victorialogs", name: "victorialogs", publisher: "@个人发布", description: "victoria logs", tags: ["软件开发"], type: "mcp" },
  { id: "zxx-test", name: "zxx测试上下架", publisher: "@个人发布", description: "", tags: ["办公人事", "产品设计"], type: "mcp" },
  { id: "qwe", name: "qwe", publisher: "@个人发布", description: "", tags: ["办公人事", "产品设计"], type: "mcp" },
  { id: "custom-sse", name: "自定义sse", publisher: "@个人发布", description: "判断闰年的sse协议的mcp", tags: ["办公人事"], type: "mcp", myOrganization: true },
  { id: "test1-mcp", name: "test1", publisher: "@个人发布", description: "", tags: ["办公人事", "产品设计"], type: "mcp" },
  { id: "day-of-week", name: "今天是周几", publisher: "@个人发布", description: "", tags: ["办公人事"], type: "mcp" },
  { id: "test1-plugin", name: "test1", publisher: "@个人发布", description: "1", tags: ["产品设计", "流程自动化"], type: "plugin" },
  { id: "today-thursday", name: "今天是周四", publisher: "@个人发布", description: "", tags: ["办公人事", "产品设计", "流程自动化", "科研实验", "效率工具", "项目管理"], type: "mcp" },
  { id: "memory-rec-sum", name: "memory_rec_sum", publisher: "@个人发布", description: "Recursive summary memory (append, update, replace)", tags: [], type: "plugin" },
];
const CATEGORIES = ["全部类型", "办公人事", "产品设计", "科研实验", "流程自动化", "企业服务", "软件开发", "市场营销", "文本创作", "效率工具", "项目管理", "销售客情", "学习教育", "营销创办"];
const SERVICE_TAGS: Record<string, string[]> = {
  "bocha-search": ["效率工具"], qichacha: ["企业服务"], gamma: ["文本创作"],
  jinshuju: ["企业服务"], "hengsheng-juyuan": ["企业服务", "科研实验"], bazhuayu: ["效率工具"],
};

export default function PluginMarketplacePage() {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [category, setCategory] = useState("全部类型");
  const [type, setType] = useState<TypeFilter>("all");
  const [selected, setSelected] = useState<PlazaItem | null>(null);
  const categoryStrip = useRef<HTMLDivElement>(null);

  const items = useMemo(() => {
    const published: PlazaItem[] = PUBLISHED_COMPONENTS.map((component) => ({ kind: "published", component }));
    const thirdParty: PlazaItem[] = EXTERNAL_SERVICE_CATALOG.map((service) => ({ kind: "third_party", service }));
    const combined = [...published.slice(0, 6), ...thirdParty, ...published.slice(6)];
    const keyword = query.trim().toLowerCase();
    return combined.filter((item) => {
      if (source === "mine" && (item.kind !== "published" || !item.component.myOrganization)) return false;
      if (source === "third_party" && item.kind !== "third_party") return false;
      const itemType = item.kind === "third_party" ? "mcp" : item.component.type;
      if (type !== "all" && itemType !== type) return false;
      const tags = item.kind === "third_party" ? SERVICE_TAGS[item.service.id] ?? [] : item.component.tags;
      if (category !== "全部类型" && !tags.includes(category)) return false;
      if (!keyword) return true;
      const haystack = item.kind === "third_party"
        ? [item.service.name, item.service.description, item.service.vendor, ...tags].join(" ")
        : [item.component.name, item.component.description, item.component.publisher, ...tags].join(" ");
      return haystack.toLowerCase().includes(keyword);
    });
  }, [query, source, category, type]);

  return <div className="min-h-full bg-[#f8f9fc] px-5 pb-12 pt-9 lg:px-10">
    <div className="mx-auto max-w-[1440px]">
      <h1 className="text-[34px] font-bold leading-tight tracking-[0.01em] text-[#252d43]"><span className="text-[#3ba5ff]">组件</span>聚广场，赋能新体验</h1>
      <div className="mt-7 flex flex-wrap items-center gap-2">
        <label className="relative block w-[220px]"><span className="sr-only">搜索组件</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索组件" className="h-8 w-full rounded border border-[#bac4d5] bg-white pl-3 pr-8 text-[13px] outline-none placeholder:text-[#9aa7bd] focus:border-blue-500" /><Search className="pointer-events-none absolute right-2.5 top-2 size-4 text-[#334057]" /></label>
        <label><span className="sr-only">组件类型</span><select value={type} onChange={(event) => setType(event.target.value as TypeFilter)} className="h-8 min-w-[120px] rounded border border-[#bac4d5] bg-white px-3 text-[13px] text-[#303a50] outline-none focus:border-blue-500"><option value="all">全部组件</option><option value="mcp">MCP</option><option value="plugin">插件</option></select></label>
      </div>
      <div className="mt-3 flex items-center gap-3 text-[13px]">
        {([{ id: "all", label: "全部组件" }, { id: "mine", label: "我的组织" }, { id: "third_party", label: "第三方服务" }] as const).map((tab) => <button key={tab.id} type="button" onClick={() => setSource(tab.id)} aria-pressed={source === tab.id} className={cn("rounded-full px-4 py-1.5 transition-colors", source === tab.id ? "bg-[#e9f3ff] font-semibold text-[#2468f3]" : "text-[#374158] hover:text-blue-600")}>{tab.label}</button>)}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" aria-label="向左滚动分类" onClick={() => categoryStrip.current?.scrollBy({ left: -320, behavior: "smooth" })} className="hidden shrink-0 text-[#a1afc3] hover:text-blue-600 lg:block"><ChevronLeft className="size-4" /></button>
        <div ref={categoryStrip} className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="业务分类">
          {CATEGORIES.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className={cn("shrink-0 rounded-full px-3 py-1.5 text-[13px] hover:text-blue-600", category === item ? "bg-[#e9f3ff] font-semibold text-[#2468f3]" : "text-[#303a50]")}>{item}</button>)}
        </div>
        <button type="button" aria-label="向右滚动分类" onClick={() => categoryStrip.current?.scrollBy({ left: 320, behavior: "smooth" })} className="hidden shrink-0 text-[#303a50] hover:text-blue-600 lg:block"><ChevronRight className="size-4" /></button>
      </div>
      {items.length ? <section className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="组件列表">
        {items.map((item) => {
          const service = item.kind === "third_party" ? item.service : null;
          const component = item.kind === "published" ? item.component : null;
          const id = service ? "service-" + service.id : "published-" + component?.id;
          const name = service?.name ?? component?.name ?? "";
          const description = service?.description ?? component?.description ?? "";
          const tags = service ? SERVICE_TAGS[service.id] ?? [] : component?.tags ?? [];
          const itemType = service ? "mcp" : component?.type;
          return <button key={id} type="button" onClick={() => setSelected(item)} className="group relative flex min-h-[190px] flex-col overflow-hidden rounded-xl border border-[#d8e0ed] bg-white p-6 text-left transition-colors hover:border-[#a9c9f9] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500">
            <span className={cn("absolute right-0 top-0 rounded-bl-xl px-2 py-1 text-[12px] leading-4", itemType === "mcp" ? "bg-[#cfedf9] text-[#16628b]" : "bg-[#dcd5fa] text-[#4832ac]")}>{itemType === "mcp" ? "MCP" : "插件"}</span>
            <span className="flex items-start gap-3 pr-10">
              {service ? <ServiceLogo src={service.logoSrc} className="size-12 shrink-0 rounded-lg" /> : <span className={cn("grid size-12 shrink-0 place-items-center rounded-lg", itemType === "mcp" ? "bg-[#fff9ed] text-[#f5a135]" : "bg-[#44cba9] text-white")}>{itemType === "mcp" ? <Puzzle className="size-6 fill-current stroke-white" /> : <Plug className="size-6 fill-current stroke-white" />}</span>}
              <span className="min-w-0 pt-1"><span className="block truncate text-[15px] font-semibold leading-5 text-[#1e283a]">{name}</span><span className="mt-0.5 block text-xs text-[#74839c]">{service ? "@平台预置 · 第三方服务" : component?.publisher}</span></span>
            </span>
            <span className="mt-4 line-clamp-2 min-h-10 text-[13px] leading-5 text-[#65758f]">{description || "\u00a0"}</span>
            <span className="mt-auto flex flex-wrap gap-1.5 pt-3">{tags.map((tag) => <span key={tag} className="rounded-sm bg-[#f0f2f5] px-2 py-1 text-[11px] leading-4 text-[#738199]">{tag}</span>)}</span>
          </button>;
        })}
      </section> : <div className="mt-8 rounded-xl border border-dashed border-[#cbd5e1] bg-white p-14 text-center text-sm text-slate-500">没有找到匹配的组件</div>}
    </div>
    <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      <DialogContent className="sm:max-w-[620px]">
        {selected ? <>
          <DialogHeader>
            <div className="flex items-start gap-3 pr-8">
              {selected.kind === "third_party" ? <ServiceLogo src={selected.service.logoSrc} className="size-12 shrink-0 rounded-lg" /> : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-[#fff9ed] text-[#f5a135]"><Puzzle className="size-6" /></span>}
              <div><DialogTitle className="text-xl">{selected.kind === "third_party" ? selected.service.name : selected.component.name}</DialogTitle><DialogDescription className="mt-1 text-left">{selected.kind === "third_party" ? "@平台预置 · 第三方服务" : selected.component.publisher}</DialogDescription></div>
            </div>
          </DialogHeader>
          <p className="text-sm leading-6 text-[#526179]">{selected.kind === "third_party" ? selected.service.description : selected.component.description || "暂无描述"}</p>
          {selected.kind === "third_party" ? <>
            <div className="grid gap-4 border-y border-slate-100 py-4 text-sm sm:grid-cols-3"><div><span className="text-slate-400">组件类型</span><p className="mt-1 font-medium">MCP</p></div><div><span className="text-slate-400">业务分类</span><p className="mt-1 font-medium">{(SERVICE_TAGS[selected.service.id] ?? []).join("、")}</p></div><div><span className="text-slate-400">服务商</span><p className="mt-1 font-medium">{selected.service.name}</p></div></div>
            <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm"><p className="font-medium text-slate-800">平台支持的第三方 MCP</p><p className="mt-1 leading-5 text-slate-500">服务可先添加到应用或工作流，再为当前配置选择授权凭证；凭证由「MCP 管理 → 授权凭证」统一管理。</p></div>
            <div><h3 className="text-sm font-semibold text-slate-800">可用能力</h3><ul className="mt-2 space-y-2 text-sm text-slate-600">{selected.service.capabilities.map((capability) => <li key={capability}>• {capability}</li>)}</ul></div>
          </> : <div className="flex flex-wrap gap-2">{selected.component.tags.map((tag) => <span key={tag} className="rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">{tag}</span>)}</div>}
          <DialogFooter><button type="button" onClick={() => setSelected(null)} className="h-9 rounded-md border border-slate-200 px-4 text-sm text-slate-700 hover:bg-slate-50">关闭</button>{selected.kind === "third_party" ? <Link href="/mcp-management" className="inline-flex h-9 items-center rounded-md bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700">管理授权凭证</Link> : null}</DialogFooter>
        </> : null}
      </DialogContent>
    </Dialog>
  </div>;
}
