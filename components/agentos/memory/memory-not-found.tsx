"use client";

import { useRouter } from "next/navigation";
import { Button } from "@arco-design/web-react";
import { PageHeader } from "@/components/agentos/shared/page-header";
import { PageLevelEmpty } from "@/components/aiux/components/PageLevelEmpty";

export function MemoryNotFound({ title, name, backHref }: { title: string; name: string; backHref: string }) {
  const router = useRouter();
  return (
    <div className="flex h-full min-w-0 flex-col bg-[color:var(--color-bg-2)]">
      <PageHeader title={title} backHref={backHref} />
      <div className="min-h-0 flex-1">
        <PageLevelEmpty
          title={`未找到该${name}`}
          description={`该${name}可能已被删除`}
          actions={
            <Button type="primary" onClick={() => router.push(backHref)}>
              返回列表
            </Button>
          }
        />
      </div>
    </div>
  );
}
