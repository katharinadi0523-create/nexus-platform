"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { ModelRouteList } from "./model-route-list";
import { ModelServiceList } from "./model-service-list";

const TABS = [
  { key: "services", title: "模型服务" },
  { key: "routes", title: "模型路由" },
];

export function ModelManagementPage() {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const tab = TABS.find((item) => item.key === requested)?.key ?? TABS[0].key;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="模型管理" tabs={TABS} activeTab={tab} onTabChange={(key) => router.replace(`/model-connections?tab=${key}`)} />
      <div className="min-h-0 flex-1 overflow-auto p-6">{tab === "routes" ? <ModelRouteList /> : <ModelServiceList />}</div>
    </div>
  );
}
