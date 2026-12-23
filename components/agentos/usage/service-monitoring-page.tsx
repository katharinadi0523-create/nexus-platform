"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Divider, Tabs } from "@arco-design/web-react";
import { QuotaSettingsTab } from "./quota-settings-tab";
import { ServiceOverviewTab } from "./service-overview-tab";
import { TokenUsageTab } from "./token-usage-tab";

type ServiceMonitoringTabKey = "overview" | "usage" | "quota";

const TABS: { key: ServiceMonitoringTabKey; title: string }[] = [
  { key: "overview", title: "服务监控" },
  { key: "usage", title: "Token 用量" },
  { key: "quota", title: "配额设置" },
];

function resolveTab(raw: string | null): ServiceMonitoringTabKey {
  if (raw === "usage" || raw === "quota") return raw;
  return "overview";
}

export function ServiceMonitoringPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = resolveTab(searchParams.get("tab"));

  const handleTabChange = (next: string) => {
    const tab = resolveTab(next);
    const href = tab === "overview" ? "/service-monitoring" : `/service-monitoring?tab=${tab}`;
    router.replace(href, { scroll: false });
  };

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">服务监控</h1>
        <Tabs
          type="line"
          activeTab={activeTab}
          onChange={handleTabChange}
          className="service-detail-page-header-tabs data-source-manage-header-tabs"
          style={{ marginTop: 12 }}
        >
          {TABS.map((tab) => (
            <Tabs.TabPane key={tab.key} title={tab.title} />
          ))}
        </Tabs>
        <Divider style={{ margin: 0 }} />
      </div>

      {activeTab === "overview" ? <ServiceOverviewTab /> : null}
      {activeTab === "usage" ? <TokenUsageTab /> : null}
      {activeTab === "quota" ? <QuotaSettingsTab /> : null}
    </div>
  );
}
