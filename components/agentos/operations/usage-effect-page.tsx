"use client";

import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { SkillsOverviewTab } from "@/components/agentos/skill-quality/skills-overview-tab";
import { useCurrentWorkspace } from "@/components/layout/workspace-store";
import { EffectAnalysisTab } from "./effect-analysis-tab";
import { EffectOverviewTab } from "./effect-overview-tab";
import { MetricDefinitionTab } from "./metric-definition-tab";
import { useQueryState } from "./use-query-state";

const TABS = [
  { key: "overview", title: "效果概览" },
  { key: "analysis", title: "智能分析" },
  { key: "skills", title: "技能" },
  { key: "metrics", title: "指标定义" },
];

export function UsageEffectPage() {
  const workspace = useCurrentWorkspace();
  const { params, setQuery } = useQueryState();
  const requested = params.get("tab");
  const tab = TABS.some((item) => item.key === requested) ? requested! : "overview";

  if (workspace.isNew) {
    return (
      <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="使用与效果" />
        <PageLevelEmpty description="这个空间还没有智能体，使用后才能看效果" />
      </div>
    );
  }

  return (
    <div className="flex min-h-full min-w-[1000px] flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="使用与效果"
        tabs={TABS}
        activeTab={tab}
        onTabChange={(key) => setQuery({ tab: key === "overview" ? undefined : key })}
      />
      <div className="flex flex-1 flex-col gap-4 p-6">
        {tab === "overview" ? <EffectOverviewTab /> : null}
        {tab === "analysis" ? <EffectAnalysisTab /> : null}
        {tab === "skills" ? <SkillsOverviewTab /> : null}
        {tab === "metrics" ? <MetricDefinitionTab /> : null}
      </div>
    </div>
  );
}
