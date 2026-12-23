"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@arco-design/web-react";
import { FieldList } from "@/components/agentos/shared/field-list";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";
import { useTermBanks } from "@/lib/mock/agentos/term-banks";
import { EntryTable } from "./entry-table";
import { TermBankDrawer } from "./term-bank-drawer";

const LIST_PATH = "/term-bank";

type DetailTab = "synonym" | "term" | "info";

export function TermBankDetailPage({ id }: { id: string }) {
  const router = useRouter();
  const bank = useTermBanks().find((item) => item.id === id);
  const [tab, setTab] = useState<DetailTab>("synonym");
  const [editOpen, setEditOpen] = useState(false);

  if (!bank) {
    return (
      <div className="flex h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
        <PageHeader title="术语库详情" backHref={LIST_PATH} />
        <div className="min-h-0 flex-1">
          <PageLevelEmpty
            title="未找到该术语库"
            description="该术语库可能已被删除"
            actions={
              <Button type="primary" onClick={() => router.push(LIST_PATH)}>
                返回列表
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader
        title={bank.name}
        backHref={LIST_PATH}
        extra={
          <Button type="secondary" onClick={() => setEditOpen(true)}>
            编辑
          </Button>
        }
        tabs={[
          { key: "synonym", title: `同义词（${bank.entries.synonym.length}）` },
          { key: "term", title: `专有名词（${bank.entries.term.length}）` },
          { key: "info", title: "基本信息" },
        ]}
        activeTab={tab}
        onTabChange={(key) => setTab(key as DetailTab)}
      />
      <div className="flex flex-1 flex-col p-6">
        {tab === "info" ? (
          <FieldList
            labelWidth={74}
            fields={[
              { label: "名称", value: bank.name },
              { label: "创建人", value: bank.creator },
              { label: "创建时间", value: bank.createdAt },
              { label: "更新时间", value: bank.updatedAt },
              { label: "描述", value: bank.description || "—", wide: true },
            ]}
          />
        ) : (
          <EntryTable key={tab} bank={bank} kind={tab} />
        )}
      </div>
      <TermBankDrawer visible={editOpen} record={bank} onClose={() => setEditOpen(false)} />
    </div>
  );
}
