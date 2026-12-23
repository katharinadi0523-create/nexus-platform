"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader, type PageTab } from "@/components/agentos/shared/page-header";
import { DatasetsTab } from "./datasets-tab";
import { GradersTab } from "./graders-tab";
import { OnlineTab } from "./online-tab";
import { RunsTab } from "./runs-tab";

type EvaluationTabKey = "runs" | "datasets" | "graders" | "online";

const EVALUATION_TABS: (PageTab & { key: EvaluationTabKey })[] = [
  { key: "runs", title: "评测任务" },
  { key: "datasets", title: "评测集" },
  { key: "graders", title: "评分器" },
  { key: "online", title: "线上抽检" },
];

function resolveTab(raw: string | null): EvaluationTabKey {
  return EVALUATION_TABS.some((tab) => tab.key === raw)
    ? (raw as EvaluationTabKey)
    : "runs";
}

export function EvaluationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveTab(searchParams.get("tab"));

  const handleTabChange = (key: string) => {
    router.replace(`/agent-evaluation?tab=${key}`);
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="Agent 评测"
        tabs={EVALUATION_TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      <div className="flex min-h-0 flex-1 flex-col p-6">
        {activeTab === "runs" ? <RunsTab /> : null}
        {activeTab === "datasets" ? <DatasetsTab /> : null}
        {activeTab === "graders" ? <GradersTab /> : null}
        {activeTab === "online" ? <OnlineTab /> : null}
      </div>
    </div>
  );
}
