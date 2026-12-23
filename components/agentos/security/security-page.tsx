"use client";

import type { ComponentType } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader, type PageTab } from "@/components/agentos/shared/page-header";
import { CredentialsTab } from "./credentials/credentials-tab";
import { DataAccessTab } from "./data-access-tab";
import { FileTransferTab } from "./file-transfer-tab";
import { LogsTab } from "./logs-tab";
import { PolicyTab } from "./policy-tab";
import { RiskApprovalTab } from "./risk-approval-tab";
import { TasksLexiconTab } from "./tasks-lexicon-tab";

const SECURITY_TABS: (PageTab & { Content: ComponentType })[] = [
  { key: "policy", title: "防护策略", Content: PolicyTab },
  { key: "data", title: "数据访问", Content: DataAccessTab },
  { key: "transfer", title: "文件传输", Content: FileTransferTab },
  { key: "approval", title: "高风险动作审批", Content: RiskApprovalTab },
  { key: "tasks", title: "词库与防护任务", Content: TasksLexiconTab },
  { key: "credentials", title: "凭证", Content: CredentialsTab },
  { key: "logs", title: "防护日志", Content: LogsTab },
];

export function SecurityPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("tab");
  const { key: activeTab, Content } = SECURITY_TABS.find((tab) => tab.key === requested) ?? SECURITY_TABS[0];

  const handleTabChange = (next: string) => {
    router.replace(`/security?tab=${next}`, { scroll: false });
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="安全策略"
        tabs={SECURITY_TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
      />
      <div className="flex min-w-0 flex-1 flex-col p-6">
        <Content />
      </div>
    </div>
  );
}
