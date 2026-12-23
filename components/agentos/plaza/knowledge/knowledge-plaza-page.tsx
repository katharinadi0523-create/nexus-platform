"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Pagination, Select } from "@arco-design/web-react";
import { IconFile, IconRobot } from "@arco-design/web-react/icon";
import { PlazaCard, PlazaCardMeta, PlazaGrid, type PlazaCardTag } from "@/components/agentos/plaza/plaza-card";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SearchBox } from "@/components/aiux/components/SearchBox";
import { LIST_CARD_PAGE_SIZE_3COL } from "@/components/aiux/patterns/listPageLayout";
import {
  KNOWLEDGE_RESOURCE_TYPES,
  knowledgePlazaItems,
  useKnowledgeUsage,
  type KnowledgePlazaItem,
  type KnowledgeResourceType,
  type KnowledgeUsage,
} from "@/lib/mock/agentos/knowledge-plaza";
import { cn } from "@/lib/utils";
import { PillFilter } from "./pill-filter";
import { RESOURCE_KINDS, ResourceLogo } from "./resource-kinds";

type SourceFilter = "all" | "platform" | "org" | "mine";
type SortKey = "popular" | "latest";

const ALL_CATEGORIES = "all";

const SOURCES: { value: SourceFilter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "platform", label: "平台精选" },
  { value: "org", label: "我的组织" },
  { value: "mine", label: "已添加和申请中" },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "popular", label: "使用最多" },
  { value: "latest", label: "最近更新" },
];

const COMPARE: Record<SortKey, (a: KnowledgePlazaItem, b: KnowledgePlazaItem) => number> = {
  popular: (a, b) => b.agentCount - a.agentCount,
  latest: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
};

function ResourceCard({ item, usage, onOpen }: { item: KnowledgePlazaItem; usage: KnowledgeUsage; onOpen: () => void }) {
  const tags: PlazaCardTag[] = [{ label: item.category }];
  if (item.type === "database") tags.push({ label: item.databaseType });
  if (usage === "added") tags.push({ label: "已添加", tone: "success" });
  else if (usage === "pending") tags.push({ label: "申请中", tone: "warning" });
  else if (item.access === "apply") tags.push({ label: "需要申请" });

  return (
    <PlazaCard
      logo={<ResourceLogo type={item.type} />}
      name={item.name}
      publisher={item.publisher}
      updatedAt={item.updatedAt}
      description={item.description}
      tags={tags}
      corner={item.publisherType === "platform" ? { label: "平台精选", tone: "primary" } : undefined}
      footer={
        <>
          <PlazaCardMeta title="规模" icon={<IconFile />}>
            {RESOURCE_KINDS[item.type].size(item)}
          </PlazaCardMeta>
          <PlazaCardMeta title="正在使用的智能体" icon={<IconRobot />}>
            {item.agentCount} 个智能体在用
          </PlazaCardMeta>
        </>
      }
      actionLabel="查看"
      onOpen={onOpen}
    />
  );
}

/** 一类资源的筛选和卡片。换类型时用 key 重建，筛选随之清空。 */
function ResourceList({ type }: { type: KnowledgeResourceType }) {
  const router = useRouter();
  const usages = useKnowledgeUsage();
  const kindName = RESOURCE_KINDS[type].name;
  const [keyword, setKeyword] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [category, setCategory] = useState(ALL_CATEGORIES);
  const [sort, setSort] = useState<SortKey>("popular");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(LIST_CARD_PAGE_SIZE_3COL);

  const categories = useMemo(() => {
    const names = new Set(knowledgePlazaItems.filter((item) => item.type === type).map((item) => item.category));
    return [{ value: ALL_CATEGORIES, label: "全部类型" }, ...[...names].map((name) => ({ value: name, label: name }))];
  }, [type]);

  const items = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return knowledgePlazaItems
      .filter((item) => {
        if (item.type !== type) return false;
        if (source === "mine" ? !usages[item.id] : source !== "all" && item.publisherType !== source) return false;
        if (category !== ALL_CATEGORIES && item.category !== category) return false;
        return `${item.name} ${item.description} ${item.publisher}`.toLowerCase().includes(query);
      })
      .sort(COMPARE[sort]);
  }, [type, keyword, source, category, sort, usages]);

  const currentPage = Math.min(page, Math.max(1, Math.ceil(items.length / pageSize)));
  const paged = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const reset = () => {
    setKeyword("");
    setSource("all");
    setCategory(ALL_CATEGORIES);
  };

  return (
    <div className="flex min-w-0 flex-col pt-3">
      <div className="mb-4 flex min-w-0 flex-wrap items-center gap-2">
        <div className="w-[240px] [&_.arco-input]:h-[30px] [&_.arco-input]:py-0">
          <SearchBox
            iconPlacement="right"
            allowClear={false}
            placeholder={`搜索${kindName}名称或发布者`}
            value={keyword}
            onChange={(value: string) => {
              setKeyword(value);
              setPage(1);
            }}
          />
        </div>
        <Select aria-label="排序" value={sort} options={SORTS} onChange={setSort} style={{ width: 112 }} />
      </div>
      <div className="mb-5 flex flex-col gap-[10px]">
        <PillFilter
          label="来源"
          value={source}
          options={SOURCES}
          onChange={(value) => {
            setSource(value);
            setPage(1);
          }}
        />
        <PillFilter
          label="类型"
          value={category}
          options={categories}
          onChange={(value) => {
            setCategory(value);
            setPage(1);
          }}
        />
      </div>

      {paged.length > 0 ? (
        <>
          <PlazaGrid label={`${kindName}列表`}>
            {paged.map((item) => (
              <ResourceCard
                key={item.id}
                item={item}
                usage={usages[item.id]?.usage ?? "none"}
                onOpen={() => router.push(`/knowledge-plaza/${item.id}`)}
              />
            ))}
          </PlazaGrid>
          <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">共 {items.length} 个</span>
            <Pagination
              current={currentPage}
              pageSize={pageSize}
              total={items.length}
              sizeCanChange
              sizeOptions={[15, 30, 60]}
              onChange={(nextPage, nextSize) => {
                setPage(nextPage);
                setPageSize(nextSize);
              }}
            />
          </div>
        </>
      ) : (
        <PageLevelEmpty
          layout="inline"
          title={`没有找到${kindName}`}
          description="换个关键词，或调整筛选条件"
          actions={<Button onClick={reset}>清空筛选</Button>}
        />
      )}
    </div>
  );
}

/** 知识广场：知识库、数据库和记忆库，版式和插件广场一致。 */
export function KnowledgePlazaPage() {
  const router = useRouter();
  const pathname = usePathname();
  const requested = useSearchParams().get("type");
  const type = KNOWLEDGE_RESOURCE_TYPES.find((item) => item.value === requested)?.value ?? "knowledge";

  return (
    <div className="min-h-full bg-[#f3f7fe] bg-[radial-gradient(ellipse_at_top_right,#e3f0ff_0%,#f3f7fe_42%,#f8fafd_100%)] px-12 pt-12 pb-8">
      <h1 className="text-[28px] leading-[36px] font-semibold tracking-tight text-[#0f131f]">知识广场</h1>
      <nav className="mt-3 mb-4 flex gap-6 border-b border-[#ebeef5]" aria-label="资源类型">
        {KNOWLEDGE_RESOURCE_TYPES.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={type === item.value}
            onClick={() => router.replace(`${pathname}?type=${item.value}`)}
            className={cn(
              "-mb-px h-10 cursor-pointer border-b-2 text-[14px] transition-colors",
              type === item.value
                ? "border-[#184ff2] font-medium text-[#184ff2]"
                : "border-transparent text-[#646c85] hover:text-[#0f131f]"
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <ResourceList key={type} type={type} />
    </div>
  );
}
