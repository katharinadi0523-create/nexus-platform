"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { useMonitoring } from "@/lib/mock/agentos/monitoring";
import { AlertList } from "./alert-list";
import { MonitoringOverview } from "./monitoring-overview";
import { NotifyGroupList } from "./notify-group-list";
import { RuleList } from "./rule-list";

export function MonitoringPage() {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const unclaimed = useMonitoring().alerts.filter((alert) => alert.handleState === "todo").length;
  const tabs = [
    { key: "overview", title: "监控总览" },
    { key: "alerts", title: unclaimed > 0 ? `告警（${unclaimed} 条待认领）` : "告警" },
    { key: "rules", title: "告警规则" },
    { key: "groups", title: "通知对象" },
  ];
  const tab = tabs.find((item) => item.key === requested)?.key ?? "overview";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="监控告警"
        tabs={tabs}
        activeTab={tab}
        onTabChange={(key) => router.replace(`/monitoring?tab=${key}`)}
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {tab === "overview" ? <MonitoringOverview /> : null}
        {tab === "alerts" ? <AlertList /> : null}
        {tab === "rules" ? <RuleList /> : null}
        {tab === "groups" ? <NotifyGroupList /> : null}
      </div>
    </div>
  );
}
