"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddedResources } from "@/components/agentos/plaza/knowledge/added-resources";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { GroupTreeSidebar, type KnowledgeBaseGroup } from "@/components/knowledge-base/GroupTreeSidebar";
import { KnowledgeBaseTable } from "@/components/knowledge-base/KnowledgeBaseTable";
import { TagList } from "./tag-list";

const TABS = [
  { key: "bases", title: "知识库" },
  { key: "tags", title: "标签" },
];

function KnowledgeBases() {
  const [group, setGroup] = useState<KnowledgeBaseGroup | null>({ id: "all", name: "全部群组" });
  return (
    <div className="flex h-full min-h-0">
      <div className="w-[260px] shrink-0 border-r border-[color:var(--color-border-2)]">
        <GroupTreeSidebar selectedGroup={group} onSelectGroup={setGroup} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 px-6 pt-4 empty:hidden [&>section]:mb-0">
          <AddedResources type="knowledge" />
        </div>
        <div className="min-h-0 flex-1">
          <KnowledgeBaseTable selectedGroup={group} />
        </div>
      </div>
    </div>
  );
}

export function KnowledgeBasePage() {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "tags" ? "tags" : "bases";
  return (
    <div className="flex h-full min-h-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title="知识库" tabs={TABS} activeTab={tab} onTabChange={(key) => router.replace(key === "tags" ? "/knowledge-base?tab=tags" : "/knowledge-base")} />
      {tab === "tags" ? (
        <div className="min-h-0 flex-1 overflow-auto p-6">
          <TagList />
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <KnowledgeBases />
        </div>
      )}
    </div>
  );
}
