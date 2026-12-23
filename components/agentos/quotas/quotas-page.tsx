"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { findQuotaResource, QUOTA_RESOURCES } from "@/lib/mock/agentos/quotas";
import { QuotaOverview } from "./quota-overview";
import { QuotaResourcePanel } from "./quota-resource-panel";

const OVERVIEW_KEY = "overview";
const TABS = [{ key: OVERVIEW_KEY, title: "总览" }, ...QUOTA_RESOURCES.map(({ key, title }) => ({ key, title }))];

export function QuotasPage() {
  const router = useRouter();
  const resource = findQuotaResource(useSearchParams().get("tab"));
  const openTab = (key: string) => router.replace(`/quotas?tab=${key}`, { scroll: false });

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="资源配额" tabs={TABS} activeTab={resource?.key ?? OVERVIEW_KEY} onTabChange={openTab} />
      <div className="flex min-w-0 flex-1 flex-col p-6">
        {resource ? <QuotaResourcePanel key={resource.key} resource={resource} /> : <QuotaOverview onOpen={openTab} />}
      </div>
    </div>
  );
}
