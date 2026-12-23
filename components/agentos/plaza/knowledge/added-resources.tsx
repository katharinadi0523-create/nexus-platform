"use client";

import Link from "next/link";
import { Tag } from "@arco-design/web-react";
import { knowledgePlazaItems, useKnowledgeUsage, type KnowledgeResourceType } from "@/lib/mock/agentos/knowledge-plaza";
import { RESOURCE_KINDS } from "./resource-kinds";

/** 从知识广场添加到本空间的资源，放在对应的列表上方。它们只读，由发布者维护。 */
export function AddedResources({ type }: { type: KnowledgeResourceType }) {
  const usages = useKnowledgeUsage();
  const items = knowledgePlazaItems.filter((item) => item.type === type && usages[item.id]);
  if (!items.length) return null;

  return (
    <section aria-label="从知识广场添加的资源" className="mb-4 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-[4px] bg-[color:var(--color-fill-1)] px-4 py-2.5 text-[14px] leading-[22px]">
      <span className="text-[color:var(--color-text-3)]">来自知识广场，只读</span>
      {items.map((item) => (
        <span key={item.id} className="inline-flex items-center gap-2">
          <Link href={`/knowledge-plaza/${item.id}`} className="font-medium text-[color:var(--color-text-1)] no-underline hover:text-[color:rgb(var(--primary-6))]">
            {item.name}
          </Link>
          <span className="text-[12px] text-[color:var(--color-text-3)]">{RESOURCE_KINDS[item.type].size(item)}</span>
          {usages[item.id].usage === "pending" ? (
            <Tag bordered={false} size="small" color="orange">
              申请中
            </Tag>
          ) : null}
        </span>
      ))}
      <Link href={`/knowledge-plaza?type=${type}`} className="ml-auto text-[color:rgb(var(--primary-6))] no-underline">
        去知识广场
      </Link>
    </section>
  );
}
