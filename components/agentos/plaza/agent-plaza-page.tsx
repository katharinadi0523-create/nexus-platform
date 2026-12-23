"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Button, Pagination, Select, Tabs } from "@arco-design/web-react";
import { AgentPlazaCard } from "@/components/agentos/plaza/agent-plaza-card";
import {
  AGENT_PLAZA_CATEGORIES,
  AGENT_PLAZA_SORTS,
  AGENT_PLAZA_TABS,
  agentToItem,
  ALL_CATEGORIES,
  filterItems,
  shelvedToItem,
  sortItems,
  TEMPLATE_ITEMS,
  WORKBENCH_ITEM,
  type AgentPlazaFilter,
  type AgentPlazaSort,
  type AgentPlazaTab,
} from "@/components/agentos/plaza/agent-plaza-items";
import { PlazaGrid } from "@/components/agentos/plaza/plaza-card";
import { WorkbenchHero } from "@/components/agentos/plaza/workbench-hero";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SearchBox } from "@/components/aiux/components/SearchBox";
import { LIST_CARD_PAGE_SIZE_3COL } from "@/components/aiux/patterns/listPageLayout";
import type { AgentKind } from "@/lib/agentos/agent-kinds";
import { PLAZA_AGENT_KIND_FILTERS, usePlazaAgents } from "@/lib/mock/agentos/plaza";
import { getShelvedMultiAgents, type ShelvedMultiAgentItem } from "@/lib/published-multi-agents";

const INITIAL_FILTER: AgentPlazaFilter = { tab: "all", kind: "all", category: ALL_CATEGORIES, keyword: "" };
const KIND_OPTIONS = PLAZA_AGENT_KIND_FILTERS.map((item) => ({
  value: item.value,
  label: item.value === "all" ? "全部类型" : item.label,
}));

const NO_SHELVED: ShelvedMultiAgentItem[] = [];
let shelvedKey = "[]";
let shelvedSnapshot = NO_SHELVED;

function getShelvedSnapshot() {
  const next = getShelvedMultiAgents();
  const key = JSON.stringify(next);
  if (key !== shelvedKey) {
    shelvedKey = key;
    shelvedSnapshot = next;
  }
  return shelvedSnapshot;
}

function subscribeShelved(listener: () => void) {
  window.addEventListener("focus", listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("focus", listener);
    window.removeEventListener("storage", listener);
  };
}

function PillTabs<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
}) {
  return (
    <Tabs
      type="rounded"
      activeTab={value}
      onChange={(key) => onChange(key as Value)}
      aria-label={label}
      className="[&_.arco-tabs-content]:hidden [&_.arco-tabs-header-title]:leading-[22px] [&_.arco-tabs-header-title:first-child]:ml-0 [&_.arco-tabs-header-title-active]:bg-[rgb(var(--primary-1))]"
    >
      {options.map((option) => (
        <Tabs.TabPane key={option.value} title={option.label} />
      ))}
    </Tabs>
  );
}

export function AgentPlazaPage() {
  const plazaAgents = usePlazaAgents();
  const shelved = useSyncExternalStore(subscribeShelved, getShelvedSnapshot, () => NO_SHELVED);
  const [filter, setFilter] = useState(INITIAL_FILTER);
  const [sort, setSort] = useState<AgentPlazaSort>("latest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(LIST_CARD_PAGE_SIZE_3COL);

  const changeFilter = (patch: Partial<AgentPlazaFilter>) => {
    setFilter((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  // 工作台平时只在横幅里，筛选后并入结果，这样也搜得到。
  const filtering =
    filter.tab !== "all" ||
    filter.kind !== "all" ||
    filter.category !== ALL_CATEGORIES ||
    filter.keyword.trim() !== "";

  const items = useMemo(() => {
    const all = [
      ...shelved.map(shelvedToItem),
      ...plazaAgents.map(agentToItem),
      ...(filtering ? [WORKBENCH_ITEM] : []),
      ...TEMPLATE_ITEMS,
    ];
    return sortItems(filterItems(all, filter), sort);
  }, [shelved, plazaAgents, filtering, filter, sort]);

  const lastPage = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const paged = items.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="-m-6 flex min-h-[calc(100%+48px)] min-w-0 flex-col gap-5 bg-[color:var(--color-fill-1)] p-6">
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 className="text-[24px] leading-9 font-semibold text-[color:var(--color-text-1)]">Agent 广场</h1>
        <div className="flex min-w-0 items-center gap-2">
          <div className="w-[220px] [&_.arco-input]:h-[30px] [&_.arco-input]:py-0">
            <SearchBox
              iconPlacement="right"
              allowClear={false}
              placeholder="搜索 Agent 名称"
              value={filter.keyword}
              onChange={(keyword) => changeFilter({ keyword })}
            />
          </div>
          <Select
            aria-label="分类"
            value={filter.category}
            options={AGENT_PLAZA_CATEGORIES}
            onChange={(category: string) => changeFilter({ category })}
            style={{ width: 112 }}
          />
          <Select
            aria-label="排序"
            value={sort}
            options={AGENT_PLAZA_SORTS}
            onChange={(next: AgentPlazaSort) => {
              setSort(next);
              setPage(1);
            }}
            style={{ width: 112 }}
          />
        </div>
      </header>

      <WorkbenchHero item={WORKBENCH_ITEM} />

      <div className="flex min-w-0 flex-col gap-3">
        <PillTabs<AgentPlazaTab>
          label="来源"
          value={filter.tab}
          options={AGENT_PLAZA_TABS}
          onChange={(tab) => changeFilter({ tab })}
        />
        <PillTabs<"all" | AgentKind>
          label="Agent 类型"
          value={filter.kind}
          options={KIND_OPTIONS}
          onChange={(kind) => changeFilter({ kind })}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        {paged.length > 0 ? (
          <PlazaGrid label="Agent 列表">
            {paged.map((item) => (
              <AgentPlazaCard key={item.key} item={item} />
            ))}
          </PlazaGrid>
        ) : (
          <PageLevelEmpty
            layout="inline"
            title="没有找到 Agent"
            description="换个关键词，或调整筛选条件"
            actions={<Button onClick={() => changeFilter(INITIAL_FILTER)}>清空筛选</Button>}
          />
        )}
      </div>

      {items.length > 0 ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] leading-[22px] text-[color:var(--color-text-3)]">共 {items.length} 条</span>
          <Pagination
            current={currentPage}
            pageSize={pageSize}
            total={items.length}
            sizeCanChange
            sizeOptions={[15, 30, 60]}
            showJumper
            onChange={(nextPage, nextSize) => {
              setPage(nextPage);
              setPageSize(nextSize);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
