"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { DreamTable } from "./dream-table";
import { StoreTable } from "./store-table";

const TABS = [
  { key: "stores", title: "记忆库" },
  { key: "dreaming", title: "记忆沉淀" },
];

export function MemoryListPage() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = params.get("tab") === "dreaming" ? "dreaming" : "stores";

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title="记忆库"
        tabs={TABS}
        activeTab={tab}
        onTabChange={(key) => router.replace(key === "stores" ? pathname : `${pathname}?tab=${key}`)}
      />
      <div className="flex flex-1 flex-col p-6">
        {tab === "stores" ? (
          <StoreTable />
        ) : (
          <DreamTable
            createRequested={params.get("create") === "1"}
            requestedStoreId={params.get("storeId") ?? undefined}
          />
        )}
      </div>
    </div>
  );
}
