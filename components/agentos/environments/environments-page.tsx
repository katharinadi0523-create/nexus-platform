"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { EnvironmentList } from "./environment-list";
import { ImageList } from "./image-list";
import { SandboxList } from "./sandbox-list";

const TABS = [
  { key: "environments", title: "环境" },
  { key: "images", title: "镜像" },
  { key: "sandboxes", title: "沙箱实例" },
];

export function EnvironmentsPage() {
  const router = useRouter();
  const requested = useSearchParams().get("tab");
  const tab = TABS.find((item) => item.key === requested)?.key ?? TABS[0].key;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="执行环境"
        tabs={TABS}
        activeTab={tab}
        onTabChange={(key) => router.replace(`/environments?tab=${key}`)}
      />
      <div className="min-h-0 flex-1 overflow-auto p-6">
        {tab === "environments" ? <EnvironmentList /> : null}
        {tab === "images" ? <ImageList /> : null}
        {tab === "sandboxes" ? <SandboxList /> : null}
      </div>
    </div>
  );
}
