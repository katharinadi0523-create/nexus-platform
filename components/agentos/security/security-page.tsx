"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader, type PageTab } from "@/components/agentos/shared/page-header";
import { LogsTab } from "./logs-tab";
import { PolicyTab } from "./policy-tab";
import { TasksLexiconTab } from "./tasks-lexicon-tab";

type SecurityTabKey = "policy" | "tasks" | "logs";

const SECURITY_TABS: PageTab[] = [
  { key: "policy", title: "防护策略" },
  { key: "tasks", title: "词库与防护任务" },
  { key: "logs", title: "防护日志" },
];

function resolveTab(raw: string | null): SecurityTabKey {
  if (raw === "tasks" || raw === "logs" || raw === "policy") return raw;
  return "policy";
}

export function SecurityPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveTab(searchParams.get("tab"));

  const handleTabChange = (next: string) => {
    const tab = resolveTab(next);
    router.replace(`/security?tab=${tab}`, { scroll: false });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="安全防护"
        tabs={SECURITY_TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      <div className="flex min-w-0 flex-1 flex-col p-6">
        {activeTab === "policy" ? <PolicyTab /> : null}
        {activeTab === "tasks" ? <TasksLexiconTab /> : null}
        {activeTab === "logs" ? <LogsTab /> : null}
      </div>
    </div>
  );
}
